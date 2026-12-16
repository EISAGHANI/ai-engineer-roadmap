import type { CustomQuiz } from "../types";

/**
 * API Key Rotation (security-12): 15 hand-written questions in 3 sets of 5.
 * Sources: OWASP Secrets Management Cheat Sheet (Rotation), AWS (Rotate Secrets Manager secrets),
 * Secret rotation strategies to protect your applications, the concept card and deep dive.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Why rotate an API key on a schedule even when there is no sign it has leaked?",
      options: [
        "Providers slow down keys that are older than a few months of steady use",
        "Unknown copies stop working, and the team stays practised for emergencies",
        "Older keys are easier to guess, since attackers can brute-force them over time",
        "Scheduled rotation removes the need for a secret manager and access controls",
      ],
      correctAnswer: 1,
      explanation:
        "You rarely know every copy of a key (shell history, old notes, logs); rotation bounds how long such copies are useful, and routine makes the emergency version calm.",
    },
    {
      prompt:
        "Which order gives a zero-downtime key rotation?",
      options: [
        "Revoke old key, create new key, store it, roll out, verify new key works",
        "Create new key, revoke old key, store new key, roll out, verify traffic",
        "Store new key, roll out, revoke old key, then create the provider key",
        "Create new key, store it, roll out, verify old key unused, revoke old key",
      ],
      correctAnswer: 3,
      explanation:
        "Both keys stay valid during the overlap; you only revoke once every service has switched and the old key has gone quiet, so nothing breaks.",
    },
    {
      prompt:
        "Why must two keys be valid at the same time during a rotation?",
      options: [
        "Services pick up the new key at different moments, not all at once",
        "Providers require two active keys before they allow a key to be revoked",
        "Requests are signed with both keys, so the provider can compare them",
        "The secret manager stores the second key as a backup if the first fails",
      ],
      correctAnswer: 0,
      explanation:
        "Replicas, workers and cron jobs restart or refresh on their own schedules; the overlap keeps the not-yet-switched ones working.",
    },
    {
      prompt:
        "Rollout is done. How do you decide it is safe to revoke the old key?",
      options: [
        "The deployment pipeline reports that every service restarted cleanly",
        "A fixed hour has passed since rollout, whatever the traffic shows",
        "Per-key last-used data and your logs show the old key has gone silent",
        "A test request with the new key succeeds from one of the services",
      ],
      correctAnswer: 2,
      explanation:
        "Verification is the step teams skip: provider dashboards and your own logs of loaded key versions show whether anything still uses the old key.",
    },
    {
      prompt:
        "A leaked key has been rotated and revoked. Which question does rotation not answer?",
      options: [
        "Whether the leaked copy can still call the API",
        "Whether services now use the replacement key",
        "Whether the old key will be accepted next week",
        "What the key was used for while it was exposed",
      ],
      correctAnswer: 3,
      explanation:
        "Rotation only stops future misuse; you still need to check usage logs and billing for the exposure window, and what data the key could read.",
    },
  ],
  [
    {
      prompt:
        "In RotatingSecret, call_model catches AuthenticationError, calls llm_key.refresh() and retries once. Why?",
      options: [
        "The key may just have been rotated, so it reloads without a redeploy",
        "Authentication errors are always transient, so any retry will succeed",
        "Refreshing tells the provider to re-enable the key that was revoked",
        "The retry rotates the key itself, so services stay in sync with it",
      ],
      correctAnswer: 0,
      explanation:
        "If the old key was revoked before the cache expired, refreshing on an auth failure fetches the current version, so services recover by themselves.",
    },
    {
      prompt:
        "Every replica caches the key with a 300-second TTL. You store a new version at 12:00:00 and refresh works normally. By when have all replicas loaded it, at the latest?",
      options: ["12:00:30", "12:30:00", "12:05:00", "13:00:00"],
      correctAnswer: 2,
      explanation:
        "Each replica re-reads after at most 300 s = 5 minutes, so by 12:00:00 + 5 min = 12:05:00 every replica holds the new version.",
    },
    {
      prompt:
        "You rotate the secret used to verify signatures on incoming webhooks. The sender switches to the new secret at a moment you do not control. What should your verifier do?",
      options: [
        "Accept only the new secret from the start and ask the sender to retry failures",
        "Accept signatures from either secret during the overlap, then drop the old one",
        "Stop verifying signatures during the overlap so no legitimate webhook is lost",
        "Accept either secret permanently, so future rotations never cause any failures",
      ],
      correctAnswer: 1,
      explanation:
        "Accepting both for a bounded window gives a zero-downtime switch; keeping the old secret forever would defeat the rotation.",
    },
    {
      prompt:
        "Old-key traffic dropped to zero ten minutes after rollout. A weekly reporting job last ran three days ago and reads the key when it starts. Should you revoke now?",
      options: [
        "Yes: ten minutes of silence proves every consumer has switched to the new key",
        "Yes: batch jobs always read the newest secret version, so it is unaffected",
        "No: keys must overlap for at least a month before revoking is ever allowed",
        "Not yet: confirm the weekly job uses the new key, or wait for its next run",
      ],
      correctAnswer: 3,
      explanation:
        "Silence only covers consumers that ran since rollout; rare batch jobs are the classic surprise outage, so the quiet period must cover them.",
    },
    {
      prompt:
        "When a service reloads its key, it logs log.info('secret_loaded', version=...). Why log the version?",
      options: [
        "It lets the provider check that the service has the latest key",
        "It encrypts the key value before the log entry is ever written",
        "It shows which key each service uses without exposing the value",
        "It is needed for the secret manager to release the next version",
      ],
      correctAnswer: 2,
      explanation:
        "Version ids let you verify the rollout from your own logs; the secret value itself must never be logged.",
    },
  ],
  [
    {
      prompt:
        "During a rotation, the API pods restart with the new key and the old key is revoked. Shortly after, the background worker fails with 401 errors. What went wrong?",
      options: [
        "The new key was created with fewer permissions than the old key had",
        "The worker was rate-limited because two keys were active at once",
        "The old key was revoked before the worker had switched to the new key",
        "The secret manager deleted the old version before pods restarted",
      ],
      correctAnswer: 2,
      explanation:
        "The runbook restarted the API deployment but not the worker; revoking before every service, worker and cron job switches causes an outage.",
    },
    {
      prompt:
        "A team avoids rotating a provider key because 'nobody knows what will break'. What would make rotation routine?",
      options: [
        "Longer-lived keys, so rotation is needed less and less often",
        "An inventory of each key's services, owner and last rotation",
        "One shared key for all services, so there is only one to swap",
        "A policy to rotate only after a leak has been fully confirmed",
      ],
      correctAnswer: 1,
      explanation:
        "Not knowing where a key is used makes rotation scary, so it never happens; an inventory turns it into a scripted, checkable procedure.",
    },
    {
      prompt:
        "A leaked key with write access is being actively abused. Full rollout of a new key takes 40 minutes. What is a reasonable call?",
      options: [
        "Revoke quickly to stop the abuse, accepting brief errors during rollout",
        "Keep the old key active until rollout is fully verified, as in the runbook",
        "Wait for the provider to detect the abuse and revoke the key on its own",
        "Rotate at the next scheduled window, since the runbook exists for that",
      ],
      correctAnswer: 0,
      explanation:
        "In a severe leak, stopping ongoing misuse can matter more than zero downtime; the normal overlap is for planned rotations.",
    },
    {
      prompt:
        "Which credential is usually the best fit for fully managed rotation by the secret manager itself?",
      options: [
        "A third-party model provider key created in its web console",
        "A database password the manager can update on both sides",
        "A webhook secret that an external sender must also configure",
        "A signing key pinned inside mobile apps already in users' hands",
      ],
      correctAnswer: 1,
      explanation:
        "Secret managers can change a database password and the stored value together; keys issued by external consoles or shared with third parties need coordinated steps.",
    },
    {
      prompt:
        "A former contractor's laptop still holds a provider key copied before last month's scheduled rotation, which revoked it. What is the risk from that copy now?",
      options: [
        "High: revoked keys still work for read-only calls",
        "High: the old key can be used to fetch the new one",
        "Medium: revoked keys keep working for thirty days",
        "Little: the revoked key no longer authenticates",
      ],
      correctAnswer: 3,
      explanation:
        "This is the point of regular rotation: copies you never knew about, in logs or on laptops, become useless once the key they hold is revoked.",
    },
  ],
];

export default quiz;
