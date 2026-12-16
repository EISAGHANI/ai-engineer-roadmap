import type { CustomQuiz } from "../types";

/**
 * Kubernetes Basics (deployment-03): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept card and deep dive for deployment-03, Kubernetes Docs (Learn Kubernetes Basics),
 * Burns et al. (Borg, Omega, and Kubernetes).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "A Deployment declares `replicas: 3`. A node fails and takes one of the three pods with it. What does Kubernetes do, and why?",
      options: [
        "Nothing until an operator runs kubectl apply again, since manifests are applied only once",
        "It moves the failed node's disk image to another node and resumes the same pod there",
        "It scales the Deployment down to 2 replicas so the desired state matches the surviving pods",
        "A controller sees 2 pods instead of the desired 3 and creates a new one on a healthy node",
      ],
      correctAnswer: 3,
      explanation:
        "Controllers run a reconciliation loop: compare desired with actual state and act to close the gap. The scheduler places the replacement pod on a node with room.",
    },
    {
      prompt:
        "A Service has `selector: { app: rag-api }`, but the Deployment's pod template is labelled `app: rag_api`. The pods are Running. What do clients of the Service see?",
      options: [
        "Normal responses, because Services find pods by the Deployment's name as a fallback",
        "Connection errors, because the Service selects pods by label and no pod matches it",
        "Slow responses, because the Service falls back to round robin across every pod in the cluster",
        "Normal responses after a delay, because Kubernetes rewrites mismatched labels automatically",
      ],
      correctAnswer: 1,
      explanation:
        "Services are connected to pods through labels, not names. With no matching (and ready) pods, the Service has no endpoints to send traffic to.",
    },
    {
      prompt: "A container spec sets `resources: { requests: { memory: 512Mi }, limits: { memory: 1Gi } }`. What does each number do?",
      options: [
        "The request is a soft hint for logs, while the limit is what the scheduler reserves on the node",
        "The request caps memory use, while the limit is the amount reserved when the pod is scheduled",
        "The scheduler reserves 512Mi to place the pod; using more than 1Gi gets the container OOMKilled",
        "Both values only affect autoscaling, and neither changes where the pod runs or when it is killed",
      ],
      correctAnswer: 2,
      explanation:
        "Requests drive scheduling (what must be free on a node); limits are the ceiling. Exceeding a memory limit makes the kernel kill the container.",
    },
    {
      prompt: "Why do teams run their API as a Deployment instead of creating Pods directly with kubectl?",
      options: [
        "A bare pod is not replaced if it dies, while a Deployment keeps N replicas and rolls out updates",
        "Pods created directly cannot have readiness probes, so they never receive Service traffic",
        "Pods created directly run without network isolation, so they can only talk to localhost",
        "A bare pod can hold only one container, while a Deployment can bundle several per replica",
      ],
      correctAnswer: 0,
      explanation:
        "Deployments (via ReplicaSets) recreate missing pods and replace them gradually on updates; a standalone pod that crashes or loses its node is simply gone.",
    },
    {
      prompt: "A Service spec has `ports: [{ port: 80, targetPort: 8000 }]`. What does this mean for callers inside the cluster?",
      options: [
        "Callers must use port 8000, and the Service forwards it to port 80 inside each pod",
        "The Service opens port 80 on every node's public IP and blocks port 8000 entirely",
        "Port 80 is the health check port, and 8000 is the port that serves real requests",
        "Callers use the Service on port 80, and it forwards to port 8000 on a ready pod",
      ],
      correctAnswer: 3,
      explanation:
        "`port` is what clients connect to on the Service's stable address; `targetPort` is the container port on the selected pods that actually receives the traffic.",
    },
  ],
  [
    {
      prompt:
        "A model-server pod requests `nvidia.com/gpu: 1` and stays in Pending. The cluster has CPU nodes with plenty of free capacity. What is the most likely reason?",
      options: [
        "GPU pods must wait for a readiness probe to pass before the scheduler will place them",
        "The memory limit is too low, so the kubelet refuses to start the container on any node",
        "No node offers a free GPU resource, e.g. no GPU nodes or no NVIDIA device plugin",
        "GPU requests are ignored on CPU nodes, so the pod waits for the next cluster upgrade",
      ],
      correctAnswer: 2,
      explanation:
        "GPUs are an extended resource advertised by the device plugin on GPU nodes. If no node has one free, the scheduler cannot place the pod.",
    },
    {
      prompt:
        "A node has 4 CPU and 6 GiB of memory allocatable. Each rag-api pod requests `cpu: 250m` and `memory: 512Mi`. Counting requests only, how many of these pods fit on the node?",
      options: ["12", "16", "8", "24"],
      correctAnswer: 0,
      explanation:
        "CPU allows 4000m / 250m = 16 pods, memory allows 6144Mi / 512Mi = 12 pods. The tighter limit wins, so 12 fit.",
    },
    {
      prompt: "You need to re-embed the document corpus every night and then stop. Which Kubernetes object fits best?",
      options: [
        "A Deployment with replicas: 1, because it restarts the job automatically when it finishes",
        "A Service with a schedule annotation, because Services decide when their pods should run",
        "A ConfigMap holding the schedule, because the kubelet reads it to start containers nightly",
        "A CronJob, because it creates pods that run to completion on a schedule",
      ],
      correctAnswer: 3,
      explanation:
        "Jobs and CronJobs run pods to completion; a Deployment would treat a finished process as a failure and restart it forever.",
    },
    {
      prompt: "A team wants staging and production in one cluster, each with its own quotas and access rules. What is the standard way to separate them?",
      options: [
        "Give every staging pod a label like env: staging and rely on labels for permissions",
        "Put each environment in its own Namespace, which scopes objects, quotas and permissions",
        "Run staging pods with lower resource limits so the scheduler keeps them apart from production",
        "Create a separate Service for each environment, since Services isolate their own pods",
      ],
      correctAnswer: 1,
      explanation:
        "Namespaces group objects and carry their own resource quotas and RBAC permissions; labels alone do not control access.",
    },
    {
      prompt:
        "A three-person team runs two stateless services that call a hosted LLM API, with traffic that fits a few instances. What does the deep dive recommend?",
      options: [
        "Kubernetes from day one, since migrating later means rewriting every container image",
        "Kubernetes with GPU nodes, since any LLM-backed service needs GPU scheduling",
        "A managed container platform, adopting Kubernetes when concrete scaling pain appears",
        "Bare-metal servers, since containers add too much latency for LLM API calls",
      ],
      correctAnswer: 2,
      explanation:
        "Kubernetes pays off with many services, GPU pools or canaries, but costs real operational work. Small API-only apps are usually better served by a managed platform.",
    },
  ],
  [
    {
      prompt:
        "`kubectl get pods -l app=rag-api` shows three pods with STATUS Running but READY 0/1, and the Service returns errors. What is the most likely explanation?",
      options: [
        "The image tag is wrong, so the pods are running an empty placeholder container instead",
        "The readiness probe is failing, so the pods are kept out of the Service's endpoints",
        "The liveness probe passed, which tells the Service to wait for a manual approval step",
        "The Service selector matches too many pods, so it refuses to choose any of them",
      ],
      correctAnswer: 1,
      explanation:
        "READY 0/1 means the container runs but its readiness probe fails (for example, a model still loading or a dependency down), so no traffic is routed to it.",
    },
    {
      prompt:
        "`kubectl describe pod` for an embedding worker shows the last state as OOMKilled, every time a large batch arrives. What is the right first fix?",
      options: [
        "Add a readiness probe so the pod stops receiving batches while it is busy",
        "Raise the CPU request so the scheduler moves the pod onto a larger node",
        "Increase replicas so each pod is restarted less often by the kubelet",
        "Raise the memory limit or shrink the batch so peak memory stays under the limit",
      ],
      correctAnswer: 3,
      explanation:
        "OOMKilled means the container went over its memory limit. Either allow more memory or reduce the peak (smaller batches); CPU and replicas do not change that peak.",
    },
    {
      prompt:
        "During every rolling update of a self-hosted model server, users get errors for about a minute. The pods have no readiness probe and take 60 s to load weights. Why?",
      options: [
        "New pods count as ready as soon as the container starts, so they get traffic while still loading",
        "Rolling updates always delete every old pod first and then start all of the new ones together",
        "The Service caches the old pod IPs for one minute and only then discovers the new pods",
        "Without a readiness probe, Kubernetes restarts each new pod every few seconds during loading",
      ],
      correctAnswer: 0,
      explanation:
        "Without a readiness probe a running container is considered ready, so the Service routes to it and the rollout proceeds before the model is loaded.",
    },
    {
      prompt:
        "Several pods on a node have no resource requests or limits. One starts processing a huge batch and the others slow down or get evicted. What is the underlying problem?",
      options: [
        "Pods without requests are always given the lowest network priority by the Service",
        "The node's kubelet stops sending health checks to pods that lack resource settings",
        "Without requests and limits, one pod can take the node's resources and starve neighbours",
        "Without limits, Kubernetes moves the busy pod to a new node on every scheduling cycle",
      ],
      correctAnswer: 2,
      explanation:
        "Requests reserve capacity and limits cap usage. Without them the scheduler over-packs nodes and nothing stops one pod from consuming what others need.",
    },
    {
      prompt:
        "An engineer hot-fixes production with `kubectl set image deploy/rag-api api=...:1.5.1`. The manifests in Git still say 1.5.0. What happens on the next pipeline run of `kubectl apply -f k8s/`?",
      options: [
        "The pipeline fails, because apply refuses to change an image set by kubectl set image",
        "The Deployment rolls back to 1.5.0, silently undoing the hot-fix, because Git is applied",
        "Kubernetes keeps 1.5.1, because the most recently changed image always takes precedence",
        "Kubernetes runs both images side by side, because two sources declared different tags",
      ],
      correctAnswer: 1,
      explanation:
        "apply makes the cluster match the manifests, so the out-of-band change is overwritten. Change the tag in Git (or Helm/Kustomize values) so Git shows what is deployed.",
    },
  ],
];

export default quiz;
