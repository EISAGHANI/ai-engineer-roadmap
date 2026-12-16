import type { CustomQuiz } from "../types";

/**
 * Authentication with JWT (backend-06): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept text, code and pitfalls in src/content/concepts/backend.ts, the deep dive in
 * src/content/deep-dives/backend.ts, jwt.io (Introduction to JSON Web Tokens), RFC 7519 (JWT),
 * PyJWT documentation.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "A teammate wants to put the user's email and an internal API key in the JWT payload, saying 'it's signed, so it's safe'. What is wrong with that reasoning?",
      options: [
        "Signed payloads are encrypted, but the API key would exceed the size limit",
        "The payload is only base64url-encoded, so anyone holding the token can read it",
        "Only the header is readable; the payload is hidden but can be replayed",
        "Signing works only on numeric claims, so string claims are left unprotected",
      ],
      correctAnswer: 1,
      explanation:
        "A signature makes the payload tamper-evident, not secret; anyone can base64url-decode it, so it must never hold secrets or sensitive data.",
    },
    {
      prompt:
        "Why can an API verify a JWT on every request without a database lookup?",
      options: [
        "The token contains the user's password hash, which is compared locally",
        "The load balancer validates the token and strips it before the API sees it",
        "The token id is cached in Redis at login and looked up again on every request",
        "It checks the signature over header and payload with a key, then the expiry",
      ],
      correctAnswer: 3,
      explanation:
        "If the signature computed with the trusted key matches and exp has not passed, the claims are authentic, which is what makes JWT verification stateless.",
    },
    {
      prompt:
        "An attacker base64-decodes their token, changes \"tenant\": \"acme\" to \"tenant\": \"globex\", re-encodes it and keeps the original signature. What happens when the API verifies it?",
      options: [
        "It succeeds, because the signature only covers the header",
        "It succeeds until the token's exp claim is reached",
        "Verification fails, since the signature no longer matches",
        "It fails only when the API also checks the database",
      ],
      correctAnswer: 2,
      explanation:
        "The signature is computed over the header and payload; changing one character of the payload breaks it, and the attacker cannot re-sign without the key.",
    },
    {
      prompt:
        "Ten internal services need to verify user tokens. Why do most such setups prefer RS256 (asymmetric) over HS256 (shared secret)?",
      options: [
        "Services verify with a public key, so a compromised verifier cannot forge tokens",
        "RS256 tokens are encrypted, so their payload cannot be read by the client",
        "RS256 verification needs no key at all, which makes deployment simpler",
        "HS256 tokens expire after a fixed hour, while RS256 tokens never expire",
      ],
      correctAnswer: 0,
      explanation:
        "With HS256 every verifier holds the signing secret and could mint tokens; with RS256 only the identity provider has the private key and the services fetch public keys (JWKS).",
    },
    {
      prompt:
        "Reading this code: jwt.decode(token, SECRET, algorithms=[\"HS256\"]). What is the point of the algorithms argument?",
      options: [
        "It makes PyJWT re-sign the token with HS256 before returning the claims",
        "It pins the accepted algorithm, so 'none' or a switched one is rejected",
        "It tells PyJWT which hash to use when encrypting the returned payload",
        "It is optional metadata that is copied into the token's header",
      ],
      correctAnswer: 1,
      explanation:
        "Letting the token's own header choose the algorithm enables 'alg: none' and algorithm-confusion attacks; an explicit allowlist makes the verifier decide.",
    },
  ],
  [
    {
      prompt:
        "Access tokens live 15 minutes. A user's token was issued at 10:00 and the user is banned at 10:05, with no denylist in place. Until when will the API still accept that token?",
      options: ["10:05", "10:20", "10:15", "Until the user logs out"],
      correctAnswer: 2,
      explanation:
        "Stateless verification only checks signature and exp (10:00 + 15 min = 10:15); that is why access tokens are kept short and refresh tokens are made revocable.",
    },
    {
      prompt:
        "A multi-tenant RAG endpoint receives {\"question\": \"...\", \"tenant_id\": \"acme\"} together with a verified JWT. Where should the retrieval filter's tenant come from?",
      options: [
        "From the verified token's tenant claim, ignoring any tenant in the body",
        "From the request body, since the client knows which tenant it is using",
        "From the body, but only after checking that it is a valid, existing tenant id",
        "From whichever value is present, preferring the body when both exist",
      ],
      correctAnswer: 0,
      explanation:
        "The body is attacker-controlled, while the signed claim is proven; taking the tenant from the body lets any user query another customer's documents.",
    },
    {
      prompt:
        "Your company's identity provider issues tokens for both the billing app and the AI assistant API. A billing-app token is accepted by the assistant API. Which check is missing?",
      options: [
        "The signature check, because both apps share the same signing key",
        "The exp check, because billing tokens last longer",
        "The iat check, because the token was issued too early",
        "The audience (aud) check, which says who the token is meant for",
      ],
      correctAnswer: 3,
      explanation:
        "A valid signature only proves who issued the token; verifying aud (and iss) ensures it was issued for this API rather than another app.",
    },
    {
      prompt:
        "A browser app stores its access token in localStorage, and the page has an XSS bug. Which storage choice reduces the damage for browser sessions?",
      options: [
        "sessionStorage, since scripts cannot read it after the tab is closed",
        "An HttpOnly, Secure cookie, with CSRF protection on the API",
        "A global JavaScript variable, since it is never written to disk",
        "IndexedDB, since it is encrypted per origin by the browser",
      ],
      correctAnswer: 1,
      explanation:
        "Injected scripts can read any storage JavaScript can read, but not HttpOnly cookies; cookies then need CSRF defences because the browser sends them automatically.",
    },
    {
      prompt:
        "An agent calls internal tools (document search, email) on behalf of the logged-in user. Which credential should those tool calls carry?",
      options: [
        "A shared admin service account, so the tools never hit permission errors",
        "No credential, because internal services already trust each other",
        "The user's identity, or a narrower token derived from it",
        "The model provider's API key, since the agent is the caller",
      ],
      correctAnswer: 2,
      explanation:
        "Passing the user's identity limits the agent to what that user may do, so a hijacked prompt cannot use a powerful service account to reach other users' data.",
    },
  ],
  [
    {
      prompt:
        "To debug a login issue, a developer decodes tokens with verify_signature disabled 'just for now', and the change ships. What can an attacker now do?",
      options: [
        "Write any claims they like, such as another user's sub, and be accepted",
        "Nothing new, because the expiry claim is still checked on every request",
        "Only read other users' tokens, which were already readable anyway",
        "Only replay their own expired tokens, which is a low-severity issue",
      ],
      correctAnswer: 0,
      explanation:
        "Without signature verification the claims are just JSON the client wrote, so anyone can impersonate any user or tenant.",
    },
    {
      prompt:
        "A security review finds a production log of decoded JWT payloads containing users' emails and phone numbers. What is the underlying design mistake?",
      options: [
        "Using HS256 instead of RS256, which would have encrypted the claims",
        "Logging the signature, which lets attackers reverse the payload",
        "Setting exp too far in the future, which keeps old data valid",
        "Putting personal data in a payload that every holder can decode",
      ],
      correctAnswer: 3,
      explanation:
        "JWT payloads are readable by anyone holding the token, including logs and browser tools; keep claims to ids and roles and look up personal data server-side.",
    },
    {
      prompt:
        "A verifier uses the token header's alg value. An attacker sets alg to HS256 and signs the token with the server's RS256 public key as the HMAC secret. Why can this forged token pass?",
      options: [
        "RS256 public keys expire, so the server falls back to accepting HMAC",
        "The server HMAC-checks with the public key it holds, which matches",
        "HS256 tokens are never checked for expiry, so any signature passes",
        "The attacker has guessed the private key from the public key",
      ],
      correctAnswer: 1,
      explanation:
        "In this algorithm-confusion attack the verifier treats the public key, which is no secret, as an HMAC key; pinning the allowed algorithms per key prevents it.",
    },
    {
      prompt:
        "Freshly issued tokens are sometimes rejected on one server with 'token not yet valid', and that server's clock runs 40 seconds behind. What is the sensible fix?",
      options: [
        "Remove the iat and nbf claims from every token the service issues",
        "Extend the access token lifetime from 15 minutes to a full day",
        "Sync clocks with NTP and allow a small leeway in time checks",
        "Skip time checks on that server and rely on signature checks alone",
      ],
      correctAnswer: 2,
      explanation:
        "Time-based claims assume roughly synced clocks; NTP plus a few seconds of leeway (PyJWT supports one) tolerates skew without disabling the checks.",
    },
    {
      prompt:
        "The identity provider rotates its signing key, and services that cached the old JWKS start rejecting all new tokens. What should verifiers do?",
      options: [
        "Hard-code the newest public key in config and redeploy every service",
        "Skip verification for any token whose kid header they do not recognise",
        "Switch to HS256 so that rotation no longer needs any key distribution",
        "Pick the key by the token's kid and refetch the JWKS on an unknown kid",
      ],
      correctAnswer: 3,
      explanation:
        "The kid header names which key signed the token; refreshing the cached key set when an unknown kid appears handles rotation without accepting unverified tokens.",
    },
  ],
];

export default quiz;
