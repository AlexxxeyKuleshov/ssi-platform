"""Generate a private, local Keycloak import. Run once before starting Compose."""
import json
import os
import secrets
from pathlib import Path

os.umask(0o077)
out = Path(__file__).resolve().parent / ".local"
out.mkdir(exist_ok=True)
passwords = out / "accounts.json"
if not passwords.exists():
    passwords.write_text(json.dumps({name: secrets.token_urlsafe(18) for name in
                                     ("developer", "devops", "admin")}, indent=2))
accounts = json.loads(passwords.read_text())
origin = "http://localhost:4321"
providers = []
for name in ("google", "github"):
    client = os.getenv(name.upper() + "_CLIENT_ID")
    secret = os.getenv(name.upper() + "_CLIENT_SECRET")
    if client or secret:
        if not (client and secret):
            raise SystemExit(f"Both OAuth credentials are required for {name}")
        providers.append(dict(alias=name, providerId=name, enabled=True,
                              trustEmail=False, postBrokerLoginFlowAlias="ssi-otp",
                              config=dict(clientId=client, clientSecret=secret)))
realm = dict(realm="ssi", enabled=True, registrationAllowed=True,
             requiredActions=[dict(alias=a, providerId=a, name=a.replace("_"," ").title(),
                                   enabled=True, defaultAction=a=="CONFIGURE_TOTP", priority=i*10)
                              for i,a in enumerate(("CONFIGURE_TOTP","UPDATE_PASSWORD","VERIFY_EMAIL","UPDATE_PROFILE","VERIFY_PROFILE"),1)],
             bruteForceProtected=True, resetPasswordAllowed=False,
             otpPolicyType="totp", otpPolicyDigits=6, otpPolicyPeriod=30,
             otpPolicyAlgorithm="HmacSHA1", otpPolicyLookAheadWindow=1,
             otpPolicyInitialCounter=0, otpPolicyCodeReusable=False,
             clients=[dict(clientId="ssi-web", publicClient=True, enabled=True,
                           standardFlowEnabled=True, implicitFlowEnabled=False,
                           directAccessGrantsEnabled=False, redirectUris=[origin+"/"],
                           webOrigins=[origin], attributes={
                               "pkce.code.challenge.method":"S256",
                               "post.logout.redirect.uris":origin+"/"})],
             users=[dict(username=user, firstName=user.title(), lastName="SSI",
                         email=user+"@ssi.example", emailVerified=True, enabled=True,
                         requiredActions=["CONFIGURE_TOTP"],
                         credentials=[dict(type="password",value=password,temporary=False)])
                    for user,password in accounts.items()],
             identityProviders=providers,
             authenticationFlows=[dict(alias="ssi-otp",providerId="basic-flow",
                 topLevel=True,builtIn=False,authenticationExecutions=[
                     dict(authenticator="auth-otp-form",requirement="REQUIRED",
                          priority=10,authenticatorFlow=False,userSetupAllowed=True)])])
print("Local accounts: .local/accounts.json. OAuth providers:", [p["alias"] for p in providers])

# Isolated local test import, never used by the normal Compose configuration.
if os.getenv("SSI_PASSWORD_SANDBOX") == "1":
    realm["identityProviders"] = []
    for action in realm["requiredActions"]:
        if action["alias"] == "CONFIGURE_TOTP":
            action["defaultAction"] = False
    for user in realm["users"]:
        user["requiredActions"] = []
    (out / "password-realm.json").write_text(json.dumps(realm, indent=2))
else:
    (out / "ssi-realm.json").write_text(json.dumps(realm, indent=2))
