import type { CustomQuiz } from "../types";

/**
 * Docker (deployment-01): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept card and deep dive for deployment-01, Docker Docs (Building best practices),
 * Docker Blog (Intro Guide to Dockerfile Best Practices).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "A Dockerfile reads: `FROM python:3.12-slim` / `WORKDIR /app` / `COPY . .` / `RUN pip install -r requirements.txt`. Why does a commit that only edits one .py file still reinstall every package?",
      options: [
        "pip always ignores the Docker layer cache unless the --no-cache-dir flag is passed explicitly",
        "WORKDIR creates a fresh directory on every build, which invalidates all of the layers after it",
        "COPY . . changes whenever any file changes, so the cached pip layer after it is invalidated too",
        "Slim base images disable layer caching for RUN steps to keep the final image as small as possible",
      ],
      correctAnswer: 2,
      explanation:
        "Once one layer's inputs change, every later layer is rebuilt. Copy requirements.txt and install first, then copy the code that changes on every commit.",
    },
    {
      prompt:
        "You start a container from rag-api:1.4.0, write files to /app/data inside it, then remove the container and start a new one from the same image. What do you find in /app/data?",
      options: [
        "The files are gone, because they lived in the removed container's thin writable layer",
        "The files are still there, because Docker commits container changes back into the image",
        "The files are still there, because Docker moves container writes to an automatic volume",
        "The files are gone only if the image was rebuilt or retagged between the two container runs",
      ],
      correctAnswer: 0,
      explanation:
        "A container adds a writable layer on top of the immutable image, and that layer is deleted with the container. Data that must survive needs a volume or a database.",
    },
    {
      prompt:
        "A Dockerfile does `COPY .env .`, runs a build step that needs the key, then `RUN rm .env`. The image is pushed to a shared registry. Is the key safe?",
      options: [
        "Yes, because the rm step deletes the file before the image is tagged and pushed to the registry",
        "Yes, because registries strip any file named .env from uploaded layers during the push",
        "No, but only for users who also have shell access to the host machine that built the image",
        "No, because the layer created by COPY still contains the file and anyone who pulls can extract it",
      ],
      correctAnswer: 3,
      explanation:
        "Each instruction creates its own layer, and a later delete only hides the file. Secrets should be injected at runtime or via build secrets, never copied into a layer.",
    },
    {
      prompt: "Why does a container usually start in about the time its own process takes to start, while a virtual machine takes much longer?",
      options: [
        "Containers keep a pre-booted guest operating system cached in RAM between successive runs",
        "Containers share the host's kernel, so there is no separate operating system to boot first",
        "Containers skip loading shared libraries because the image contains only static binaries",
        "Containers run their process directly on the CPU without any isolation or namespaces at all",
      ],
      correctAnswer: 1,
      explanation:
        "A container is an isolated process on the host kernel (namespaces and cgroups), so there is no guest OS boot; a VM must boot a whole operating system.",
    },
    {
      prompt:
        "In a multi-stage Dockerfile, the final stage starts `FROM python:3.12-slim` and runs `COPY --from=build /opt/venv /opt/venv`. What does this achieve?",
      options: [
        "It runs both stages in parallel containers that share the same virtual environment at runtime",
        "It reuses the build stage's cache so the final stage can skip downloading its own base image",
        "It ships only the installed packages, leaving compilers and build caches behind in the build stage",
        "It mounts the build stage's /opt/venv as a volume so packages can be updated without a rebuild",
      ],
      correctAnswer: 2,
      explanation:
        "Only what you copy from earlier stages ends up in the final image, so build tools and caches stay out and the runtime image is smaller.",
    },
  ],
  [
    {
      prompt:
        "Two production servers both run `rag-api:latest`, yet they answer the same request differently. What is the most likely cause?",
      options: [
        "The latest tag is mutable, so the servers pulled it at different times and got different images",
        "Docker randomises the layer order of latest images, so identical tags behave differently",
        "Each server rebuilds the image locally from the Dockerfile when it sees the latest tag",
        "The latest tag disables the layer cache, so each server installs newer dependencies at start",
      ],
      correctAnswer: 0,
      explanation:
        "A tag like latest moves to whatever was pushed last. Tag with a version or commit SHA so you know exactly which code runs and can roll back to it.",
    },
    {
      prompt:
        "An image has a 120 MB base layer, a 900 MB dependency layer and a 5 MB code layer. A new build changes only the code; the base and dependency layers are reused unchanged. About how much must a server that ran the old image download?",
      options: ["1,025 MB", "905 MB", "125 MB", "5 MB"],
      correctAnswer: 3,
      explanation:
        "Layers are content-addressed, and the server already holds the identical base and dependency layers (120 + 900 MB), so only the new 5 MB code layer is pulled.",
    },
    {
      prompt:
        "A GPU image runs fine on server A, but on server B it crashes at startup with a CUDA driver error. Both have NVIDIA GPUs and the NVIDIA Container Toolkit. What should you check first?",
      options: [
        "Whether server B's Docker version supports multi-stage builds for CUDA base images",
        "Whether B's host driver is new enough for the CUDA version the image was built against",
        "Whether the image sets USER app, since non-root users cannot access GPU device files",
        "Whether server B has enough free disk space to unpack the CUDA layers of the image",
      ],
      correctAnswer: 1,
      explanation:
        "The CUDA runtime inside the image must be supported by the driver on the host, a classic cause of 'works on one server, crashes on another'.",
    },
    {
      prompt:
        "Your repo contains .git, .env, a 6 GB models/ folder and notebooks/. Why add them to .dockerignore when the Dockerfile uses `COPY . .`?",
      options: [
        "So that docker run mounts those folders read-only instead of copying them on each start",
        "So the image registry compresses those paths separately and pulls them only when needed",
        "So they are not sent as build context or copied into a layer, keeping secrets and bulk out",
        "So Docker skips them only for the final stage while earlier build stages can still use them",
      ],
      correctAnswer: 2,
      explanation:
        ".dockerignore filters the build context, so COPY . . cannot pick up secrets, history or huge weight folders, and builds stay small and fast.",
    },
    {
      prompt:
        "You serve a 15 GB model from containers that autoscale often. What is the main cost of baking the weights into the image instead of loading a pinned revision at startup?",
      options: [
        "The container cannot use a GPU because CUDA cannot read weights stored inside image layers",
        "The weights are re-downloaded from the model hub every time a container from it starts",
        "The weights become writable, so a bug in the app can corrupt them for every other container",
        "Every push and pull is huge and slow, and switching models means rebuilding the image",
      ],
      correctAnswer: 3,
      explanation:
        "Baked weights make the image enormous, slowing builds, pulls and scale-out. Loading a pinned revision keeps images slim; baking only pays off for small models needing instant start.",
    },
  ],
  [
    {
      prompt:
        "A Dockerfile has `EXPOSE 8000` and the app listens on 0.0.0.0:8000. You run `docker run rag-api:1.4.0` and `curl localhost:8000` on the host is refused. What is missing?",
      options: [
        "A HEALTHCHECK instruction, because Docker blocks traffic until the container is healthy",
        "Publishing the port with -p 8000:8000, because EXPOSE only documents the container port",
        "A USER instruction, because ports below 10000 are only reachable from root containers",
        "A WORKDIR instruction, because uvicorn cannot bind a port without a working directory set",
      ],
      correctAnswer: 1,
      explanation:
        "EXPOSE is metadata; only -p (or ports in Compose) maps a host port to the container. Without it the host has nothing listening on 8000.",
    },
    {
      prompt:
        "You run with -p 8000:8000, but the app inside the container binds to 127.0.0.1:8000. Requests from the host fail. Why?",
      options: [
        "Docker only forwards published ports to processes that run as the root user in the container",
        "The host's localhost and the container's localhost are the same interface, causing a loop",
        "The container's loopback interface is not reachable through the published port; bind 0.0.0.0",
        "Port 8000 is reserved inside containers, so the app must listen on a port above 8080",
      ],
      correctAnswer: 2,
      explanation:
        "Inside a container, 127.0.0.1 is the container itself. Traffic from a published port arrives on the container's network interface, so the server must listen on 0.0.0.0.",
    },
    {
      prompt:
        "A Python API's logs show up late or not at all when it crashes in a container, though they print fine in a terminal. Which setting from a typical AI Dockerfile addresses this?",
      options: [
        "PYTHONUNBUFFERED=1, because Python buffers stdout when it is not attached to a terminal",
        "PYTHONDONTWRITEBYTECODE=1, because .pyc files delay log writes until the process exits",
        "pip install --no-cache-dir, because the pip cache holds log handlers in memory at runtime",
        "EXPOSE 8000, because logs are streamed through the exposed port to the Docker daemon",
      ],
      correctAnswer: 0,
      explanation:
        "Without a TTY Python block-buffers stdout, so lines sit in the buffer and are lost on a crash. Unbuffered output lets docker logs see them immediately.",
    },
    {
      prompt:
        "On every deploy the old container takes the full stop timeout and is then killed, dropping in-flight requests. The Dockerfile ends with `CMD uvicorn src.main:app --host 0.0.0.0`. What is a likely cause?",
      options: [
        "uvicorn does not support graceful shutdown when it is started inside any container",
        "The image runs as a non-root user, and only root processes are allowed to receive signals",
        "The missing EXPOSE line means Docker cannot tell the server which port to drain first",
        "Shell form runs uvicorn under /bin/sh -c, which may not forward SIGTERM to the server",
      ],
      correctAnswer: 3,
      explanation:
        "In shell form the shell is PID 1 and often does not pass SIGTERM on. Exec form (CMD [\"uvicorn\", ...]) makes the server PID 1 so it can shut down gracefully.",
    },
    {
      prompt:
        "New GPU nodes added during a traffic spike take many minutes before they serve any request, mostly spent on `docker pull`. Which change helps most?",
      options: [
        "Switching the image tag from a commit SHA to latest so nodes can reuse any cached version",
        "A slimmer base image with weights loaded separately, so new nodes pull far fewer bytes",
        "Running the container as root so it can write the image layers to disk more quickly",
        "Adding EXPOSE lines for every port so the node can start routing traffic during the pull",
      ],
      correctAnswer: 1,
      explanation:
        "A node cannot start a container until the image is pulled. Multi-gigabyte CUDA images with baked weights make scale-out slow; slim images and separate weights shorten it.",
    },
  ],
];

export default quiz;
