import type { CustomQuiz } from "../types";

/**
 * OAuth 2.0 (backend-07): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept text, code and pitfalls in src/content/concepts/backend.ts, the deep dive in
 * src/content/deep-dives/backend.ts, oauth.net (OAuth 2.0), RFC 6749 (OAuth 2.0), RFC 7636 (PKCE),
 * RFC 8628 (Device Authorization Grant), OpenID Connect Core.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Your assistant needs to read a user's Google Drive files. What does OAuth 2.0 give you that asking for their Google password would not?",
      options: [
        "A copy of the password hash, so your app can log in without storing plain text",
        "A permanent API key that works for every Google account the user can access",
        "A scoped, revocable access token, without your app ever seeing the password",
        "An encrypted tunnel to Google that bypasses Google's own permission checks",
      ],
      correctAnswer: 2,
      explanation:
        "The user types the password only into the provider, approves specific scopes, and can revoke your token later without changing their password.",
    },
    {
      prompt:
        "You add 'Sign in with Google' and need to know who the user is (a stable sub and email). Which part of the standard provides that?",
      options: [
        "OpenID Connect's ID token, a signed JWT with identity claims",
        "The OAuth access token, whose scopes list the user's email",
        "The refresh token, which encodes the user's Google profile",
        "The state parameter, which the provider fills with the user id",
      ],
      correctAnswer: 0,
      explanation:
        "OAuth 2.0 answers 'what may this app access?'; OpenID Connect adds the ID token that answers 'who is this user?' for login.",
    },
    {
      prompt:
        "In the authorization code flow with PKCE, the app makes a random code_verifier and sends only its SHA-256 hash (code_challenge) in the redirect. Why does this protect the flow?",
      options: [
        "The hash encrypts the redirect URL, so the code can never be seen in transit",
        "The provider uses the hash as the access token, so no exchange step is needed",
        "The verifier replaces the client secret, so scopes no longer need user consent",
        "An intercepted code is useless without the original verifier at token exchange",
      ],
      correctAnswer: 3,
      explanation:
        "The token endpoint only redeems the code if the presented verifier hashes to the challenge sent earlier, which an attacker who only saw the code cannot provide.",
    },
    {
      prompt:
        "Your app puts a random state value in the authorization redirect and stores it in the user's session. What must the callback do with it, and why?",
      options: [
        "Send it to the token endpoint, since the provider needs it to issue tokens",
        "Check it matches the stored value, so attackers cannot inject their own code",
        "Store it as the user's id, since the provider signs it with their identity",
        "Ignore it when PKCE is used, because the verifier already covers the session",
      ],
      correctAnswer: 1,
      explanation:
        "A matching state proves the callback belongs to a flow this browser started; without it an attacker can make the victim's session complete the attacker's authorization.",
    },
    {
      prompt:
        "In a 'connect your Google Drive' flow, which role does the Drive API itself play?",
      options: [
        "The client, because it requests the user's files on the app's behalf",
        "The authorization server, because it asks the user for consent",
        "The resource server, which accepts access tokens and serves the data",
        "The resource owner, because it is where the user's files are stored",
      ],
      correctAnswer: 2,
      explanation:
        "The user is the resource owner, your app the client, Google's login and consent service the authorization server, and the Drive API the resource server.",
    },
  ],
  [
    {
      prompt:
        "You are building a document Q&A connector that only needs to read files. Later you may add 'save answer to Drive'. How should you request scopes?",
      options: [
        "Request full read-write Drive access now, so that users only see one consent screen",
        "Request a read-only scope now, and ask for write access when that feature is used",
        "Request no scopes, and let the Drive API decide what the token may access",
        "Request every Google scope available, then filter permissions in your own code",
      ],
      correctAnswer: 1,
      explanation:
        "Minimal scopes reassure users and cap the damage of a leaked token; incremental authorization asks for more only when a feature actually needs it.",
    },
    {
      prompt:
        "A nightly ingestion worker must call an internal API with its own identity, and no user is involved. Which OAuth flow fits?",
      options: [
        "Authorization code with PKCE, logging in as an admin user each night",
        "Device authorization, approving the worker from a phone each run",
        "Implicit grant, receiving the token directly in the redirect URL",
        "Client credentials, using the worker's own client id and secret",
      ],
      correctAnswer: 3,
      explanation:
        "The client credentials grant is for machine-to-machine access where the app acts as itself rather than on behalf of a user.",
    },
    {
      prompt:
        "Users run your AI command-line tool on servers without a browser and must connect their account. Which flow is designed for this?",
      options: [
        "Device authorization: the user approves a short code shown by the CLI elsewhere",
        "Client credentials: the CLI ships with one shared secret for all of its users",
        "Password grant: the CLI asks for the user's provider password directly instead",
        "Implicit grant: the CLI reads the token from a redirect to localhost",
      ],
      correctAnswer: 0,
      explanation:
        "The device flow lets input-constrained clients get a user token while the user signs in and approves on a phone or laptop.",
    },
    {
      prompt:
        "During a tool call, your agent finds the stored Drive access token has expired, and the refresh token was revoked by the user yesterday. What is the right behaviour?",
      options: [
        "Retry the Drive call with exponential backoff until the token works again",
        "Fall back to a shared service account that can read every user's files",
        "Ask the user to reconnect, since a revoked refresh token cannot be renewed",
        "Reuse the expired access token, as providers allow a grace period of hours",
      ],
      correctAnswer: 2,
      explanation:
        "Normally the refresh token yields a new access token, but once the user revokes it the only correct path is a fresh consent flow.",
    },
    {
      prompt:
        "A team starts a new single-page web app that calls a provider's API on the user's behalf. Which flow does current guidance (OAuth 2.1 and security best practices) recommend?",
      options: [
        "The implicit grant, because single-page apps cannot keep a secret",
        "The password grant, because the app is first-party and trusted",
        "Client credentials, embedding the app's secret in the JavaScript bundle",
        "Authorization code with PKCE, with no client secret in the browser",
      ],
      correctAnswer: 3,
      explanation:
        "Implicit and password grants are legacy; public clients like SPAs use the code flow with PKCE, which protects the code without needing a secret.",
    },
  ],
  [
    {
      prompt:
        "Your OAuth app registers the redirect URI pattern https://*.example.com/callback. Why do security guides forbid this?",
      options: [
        "An attacker-controlled subdomain could receive users' authorization codes",
        "Wildcards make the provider skip the consent screen for every single user",
        "Providers reject wildcard URIs at runtime, so logins fail randomly",
        "Wildcards disable PKCE, so the code exchange no longer needs a verifier",
      ],
      correctAnswer: 0,
      explanation:
        "The provider sends the code to whatever matches the registered URI; exact URIs ensure codes only reach endpoints you control.",
    },
    {
      prompt:
        "Connector refresh tokens are stored in a plain-text column next to user emails. Why is this a serious risk?",
      options: [
        "Refresh tokens expire after one use, so storing them causes login loops",
        "They are long-lived, powerful credentials; a database leak grants access",
        "Providers detect stored tokens and revoke them during their next audit",
        "Plain-text columns cannot hold tokens longer than 255 characters safely",
      ],
      correctAnswer: 1,
      explanation:
        "A refresh token can mint new access tokens for months, so treat it like a password: encrypt at rest, scope per user and tenant, and keep it out of logs.",
    },
    {
      prompt:
        "To make tool calls easier, a developer pastes the user's Drive access token into the agent's system prompt. What is the main danger?",
      options: [
        "Tokens in prompts expire faster, since providers detect the model's IP",
        "The model will refuse to call tools when it sees a credential string",
        "The token adds too many input tokens and slows each request down",
        "Prompt injection can make the model reveal or misuse the token",
      ],
      correctAnswer: 3,
      explanation:
        "Anything in the context can be echoed or exfiltrated by injected instructions; the tool layer should fetch the token for the current user at call time, outside the prompt.",
    },
    {
      prompt:
        "An email assistant was granted full mailbox access 'to keep things simple'. A malicious email then hijacks the agent. Why did the scope choice matter?",
      options: [
        "Broad scopes make tokens expire later, so the attack window was longer",
        "Full-access tokens skip PKCE, so the attacker could intercept the auth code",
        "The hijacked agent can use every permission granted, such as deleting mail",
        "Providers do not log actions taken with broad scopes, so it went unseen",
      ],
      correctAnswer: 2,
      explanation:
        "Scopes cap what a compromised agent can do; with read-only access the injection could not have sent, forwarded or deleted messages.",
    },
    {
      prompt:
        "A user clicks 'Disconnect Google Drive' in your app, and you delete the tokens from your database. What else should you do?",
      options: [
        "Call the provider's revocation endpoint so the tokens stop working there too",
        "Nothing; deleting the database rows immediately invalidates the tokens everywhere",
        "Rotate your app's client secret so that every user's tokens are reset",
        "Ask the user to change their Google password to complete the disconnect",
      ],
      correctAnswer: 0,
      explanation:
        "Tokens stay valid at the provider until they expire or are revoked, so a copy in a log or backup could still be used; revoking makes the disconnect real.",
    },
  ],
];

export default quiz;
