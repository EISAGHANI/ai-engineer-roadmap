import type { ReadingList } from "./index";

/** Further reading for area: deployment. Every URL is checked with `npm run check:links`. */
const reading: ReadingList = {
  "deployment-01": [
    {
      kind: "geeksforgeeks",
      label: "Docker Tutorial",
      url: "https://www.geeksforgeeks.org/devops/docker-tutorial/",
    },
    {
      kind: "docs",
      label: "Building best practices",
      url: "https://docs.docker.com/build/building/best-practices/",
    },
    {
      kind: "article",
      label: "Intro Guide to Dockerfile Best Practices",
      url: "https://www.docker.com/blog/intro-guide-to-dockerfile-best-practices/",
    },
  ],
  "deployment-02": [
    {
      kind: "geeksforgeeks",
      label: "Containerizing Applications with Docker Compose: Step-by-Step Tutorial",
      url: "https://www.geeksforgeeks.org/devops/containerizing-applications-with-docker-compose/",
    },
    { kind: "docs", label: "Docker Compose", url: "https://docs.docker.com/compose/" },
    {
      kind: "article",
      label: "Using Awesome-Compose to Build and Deploy Your Multi-Container Application",
      url: "https://www.docker.com/blog/using-awesome-compose-to-build-and-deploy-your-multi-container-application/",
    },
  ],
  "deployment-03": [
    {
      kind: "geeksforgeeks",
      label: "Kubernetes Tutorial",
      url: "https://www.geeksforgeeks.org/devops/kubernetes-tutorial/",
    },
    {
      kind: "docs",
      label: "Learn Kubernetes Basics",
      url: "https://kubernetes.io/docs/tutorials/kubernetes-basics/",
    },
    {
      kind: "article",
      label: "Borg, Omega, and Kubernetes",
      url: "https://research.google/pubs/borg-omega-and-kubernetes/",
    },
  ],
  "deployment-04": [
    {
      kind: "geeksforgeeks",
      label: "CI/CD Pipeline",
      url: "https://www.geeksforgeeks.org/devops/the-ci-cd-pipeline/",
    },
    {
      kind: "docs",
      label: "Continuous integration",
      url: "https://docs.github.com/en/actions/get-started/continuous-integration",
    },
    {
      kind: "article",
      label: "Continuous Integration",
      url: "https://martinfowler.com/articles/continuousIntegration.html",
    },
    {
      kind: "article",
      label: "Continuous Delivery",
      url: "https://martinfowler.com/bliki/ContinuousDelivery.html",
    },
  ],
  "deployment-05": [
    {
      kind: "geeksforgeeks",
      label: "GitHub Workflows",
      url: "https://www.geeksforgeeks.org/git/github-workflows/",
    },
    {
      kind: "docs",
      label: "GitHub Actions documentation",
      url: "https://docs.github.com/en/actions",
    },
    {
      kind: "article",
      label:
        "How to secure GitHub Actions workflows: 4 tips to handle untrusted input and tighten permissions",
      url: "https://github.blog/security/supply-chain-security/four-tips-to-keep-your-github-actions-workflows-secure/",
    },
  ],
  "deployment-06": [
    {
      kind: "docs",
      label: "CI/CD Integration for LLM Eval and Security",
      url: "https://www.promptfoo.dev/docs/integrations/ci-cd/",
    },
    {
      kind: "article",
      label: "Your AI Product Needs Evals",
      url: "https://hamel.dev/blog/posts/evals/",
    },
    {
      kind: "article",
      label: "Prompt CI/CD: version, gate, and roll out prompts like code",
      url: "https://langfuse.com/resources/engineering/prompt-cicd",
    },
  ],
  "deployment-07": [
    {
      kind: "geeksforgeeks",
      label: "Environment Variable",
      url: "https://www.geeksforgeeks.org/javascript/what-are-environment-variables-in-development/",
    },
    {
      kind: "docs",
      label: "Settings Management",
      url: "https://pydantic.dev/docs/validation/latest/concepts/pydantic_settings/",
    },
    { kind: "article", label: "The Twelve-Factor App", url: "https://12factor.net/config" },
  ],
  "deployment-08": [
    {
      kind: "geeksforgeeks",
      label: "Infrastructure as Code (IaC)",
      url: "https://www.geeksforgeeks.org/devops/what-is-infrastructure-as-code-iac/",
    },
    {
      kind: "docs",
      label: "What is Terraform",
      url: "https://developer.hashicorp.com/terraform/intro",
    },
    {
      kind: "article",
      label: "Infrastructure As Code",
      url: "https://martinfowler.com/bliki/InfrastructureAsCode.html",
    },
  ],
  "deployment-09": [
    {
      kind: "geeksforgeeks",
      label: "AWS Lambda",
      url: "https://www.geeksforgeeks.org/devops/introduction-to-aws-lambda/",
    },
    {
      kind: "docs",
      label: "What is AWS Lambda?",
      url: "https://docs.aws.amazon.com/lambda/latest/dg/welcome.html",
    },
    {
      kind: "article",
      label: "Serverless Architectures",
      url: "https://martinfowler.com/articles/serverless.html",
    },
  ],
  "deployment-10": [
    {
      kind: "geeksforgeeks",
      label: "Evaluating Cloud GPUs vs. Local GPUs for Cost and Performance",
      url: "https://www.geeksforgeeks.org/cloud-computing/evaluating-cloud-gpus-vs-local-gpus-for-cost-and-performance/",
    },
    {
      kind: "docs",
      label: "Specifications for Amazon EC2 accelerated computing instances",
      url: "https://docs.aws.amazon.com/ec2/latest/instancetypes/ac.html",
    },
    {
      kind: "article",
      label: "How much VRAM do I need for LLM inference?",
      url: "https://modal.com/blog/how-much-vram-need-inference",
    },
    {
      kind: "paper",
      label: "Efficient Memory Management for Large Language Model Serving with PagedAttention",
      url: "https://arxiv.org/abs/2309.06180",
    },
  ],
  "deployment-11": [
    {
      kind: "geeksforgeeks",
      label: "What is Ollama",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/what-is-ollama/",
    },
    { kind: "docs", label: "Ollama documentation", url: "https://docs.ollama.com/" },
    {
      kind: "article",
      label: "OpenAI compatibility",
      url: "https://ollama.com/blog/openai-compatibility",
    },
  ],
  "deployment-12": [
    {
      kind: "geeksforgeeks",
      label: "Kubernetes Autoscaling",
      url: "https://www.geeksforgeeks.org/devops/kubernetes-autoscaling/",
    },
    {
      kind: "docs",
      label: "Horizontal Pod Autoscaling",
      url: "https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/",
    },
    {
      kind: "article",
      label:
        "Kubernetes Autoscaling 101: Cluster Autoscaler, Horizontal Autoscaler, and Vertical Pod Autoscaler",
      url: "https://www.cncf.io/blog/2019/10/29/kubernetes-autoscaling-101-cluster-autoscaler-horizontal-autoscaler-and-vertical-pod-autoscaler/",
    },
  ],
  "deployment-13": [
    {
      kind: "geeksforgeeks",
      label: "Dynamic Load Balancing Algorithms",
      url: "https://www.geeksforgeeks.org/system-design/dynamic-load-balancing-algorithms/",
    },
    {
      kind: "docs",
      label: "Using nginx as HTTP load balancer",
      url: "https://nginx.org/en/docs/http/load_balancing.html",
    },
    { kind: "article", label: "Load Balancing", url: "https://samwho.dev/load-balancing/" },
  ],
  "deployment-14": [
    {
      kind: "geeksforgeeks",
      label: "Implementing Canary Releases with Docker",
      url: "https://www.geeksforgeeks.org/devops/canary-releases-with-docker/",
    },
    {
      kind: "docs",
      label: "Canary",
      url: "https://argo-rollouts.readthedocs.io/en/stable/features/canary/",
    },
    {
      kind: "article",
      label: "Canary Release",
      url: "https://martinfowler.com/bliki/CanaryRelease.html",
    },
  ],
  "deployment-15": [
    {
      kind: "geeksforgeeks",
      label: "Feature Flags and Progressive Delivery in CI/CD",
      url: "https://www.geeksforgeeks.org/devops/feature-flags-and-progressive-delivery-in-ci-cd/",
    },
    { kind: "docs", label: "Introduction", url: "https://openfeature.dev/docs/reference/intro/" },
    {
      kind: "article",
      label: "Feature Toggles (aka Feature Flags)",
      url: "https://martinfowler.com/articles/feature-toggles.html",
    },
  ],
  "deployment-16": [
    {
      kind: "docs",
      label: "Prompt Version Control",
      url: "https://langfuse.com/docs/prompt-management/features/prompt-version-control",
    },
    {
      kind: "docs",
      label: "Manage prompts",
      url: "https://docs.langchain.com/langsmith/manage-prompts",
    },
    {
      kind: "article",
      label: "Q: How should I version and manage prompts?",
      url: "https://hamel.dev/blog/posts/evals-faq/how-should-i-version-and-manage-prompts.html",
    },
  ],
  "deployment-17": [
    {
      kind: "geeksforgeeks",
      label: "Model Management in MLOPs",
      url: "https://www.geeksforgeeks.org/machine-learning/model-management-in-mlops/",
    },
    {
      kind: "docs",
      label: "ML Model Registry",
      url: "https://mlflow.org/docs/latest/ml/model-registry/",
    },
    {
      kind: "docs",
      label: "Models overview",
      url: "https://platform.claude.com/docs/en/models/overview",
    },
    {
      kind: "article",
      label: "Continuous Delivery for Machine Learning",
      url: "https://martinfowler.com/articles/cd4ml.html",
    },
  ],
  "deployment-18": [
    {
      kind: "geeksforgeeks",
      label: "How To Use Kubernetes Liveness and Readiness Probes?",
      url: "https://www.geeksforgeeks.org/devops/how-to-use-kubernetes-liveness-and-readiness-probes/",
    },
    {
      kind: "docs",
      label: "Liveness, Readiness, and Startup Probes",
      url: "https://kubernetes.io/docs/concepts/workloads/pods/probes/",
    },
    {
      kind: "article",
      label: "Implementing health checks",
      url: "https://builder.aws.com/content/3Ev53O39izHCtWLzp4XU6t8PC1O/implementing-health-checks",
    },
  ],
  "deployment-19": [
    {
      kind: "geeksforgeeks",
      label: "What is Prometheus and Grafana?",
      url: "https://www.geeksforgeeks.org/devops/what-is-prometheus-and-grafana/",
    },
    { kind: "docs", label: "Alerting", url: "https://prometheus.io/docs/practices/alerting/" },
    {
      kind: "docs",
      label: "Grafana dashboard best practices",
      url: "https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/best-practices/",
    },
    {
      kind: "article",
      label: "Data Distribution Shifts and Monitoring",
      url: "https://huyenchip.com/2022/02/07/data-distribution-shifts-and-monitoring.html",
    },
  ],
  "deployment-20": [
    {
      kind: "geeksforgeeks",
      label: "Automated Rollback Strategies",
      url: "https://www.geeksforgeeks.org/devops/automated-rollback-strategies/",
    },
    {
      kind: "docs",
      label: "kubectl rollout undo",
      url: "https://kubernetes.io/docs/reference/kubectl/generated/kubectl_rollout/kubectl_rollout_undo/",
    },
    {
      kind: "article",
      label: "Ensuring rollback safety during deployments",
      url: "https://builder.aws.com/content/3F04j2yRAAMBuPSPs50xwXZqg01/ensuring-rollback-safety-during-deployments",
    },
  ],
};

export default reading;
