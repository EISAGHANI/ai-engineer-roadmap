import type { CustomQuiz } from "../types";

/**
 * MCP Clients (agents-09): 15 hand-written questions in 3 sets of 5.
 * Sources: the agents concept text and deep dive, Model Context Protocol docs (Understanding MCP clients,
 * Build an MCP client), Anthropic Engineering (Code execution with MCP), MCP Python SDK.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "Your agent uses a GitHub server, a docs server and a database server. How many MCP clients does the host run?",
      options: [
        "One client, shared by all three servers",
        "Six: one per direction for each server",
        "Three: one per server connection",
        "None; the model connects to servers itself",
      ],
      correctAnswer: 2,
      explanation: "Each client keeps exactly one connection to one server, so three servers means three clients inside the host.",
    },
    {
      prompt: "In MCP terms, which role owns the LLM conversation and the user interface?",
      options: [
        "The host application, which runs the clients and talks to the model",
        "The MCP client, which embeds a model and renders the chat window",
        "The MCP server, which streams the conversation to connected apps",
        "The model provider, which manages MCP sessions on its own servers",
      ],
      correctAnswer: 0,
      explanation: "The host (chat app, IDE, your agent) owns the conversation and UI and creates one client per server.",
    },
    {
      prompt: "Two connected servers both expose a tool named `search`. What should the host do?",
      options: [
        "Drop the second server, since MCP allows only one tool per name",
        "Merge them into one tool and call both servers on every search",
        "Pick one at random on each call so that both servers get used",
        "Namespace them, e.g. github_search and docs_search, and route by name",
      ],
      correctAnswer: 3,
      explanation: "Namespacing avoids clashes and lets the host's routing table send each call to the right client.",
    },
    {
      prompt: "What does the host need in order to route a model's tool call to the right MCP server?",
      options: [
        "The server's source code, to check which function implements the tool",
        "A routing table from each tool name to the client that owns the tool",
        "A second LLM call that asks the model which server it meant to use",
        "The JSON-RPC id from the initialize handshake of the first server",
      ],
      correctAnswer: 1,
      explanation: "The host collects tools from all clients and remembers which client each (namespaced) tool came from.",
    },
    {
      prompt: "How do MCP tool definitions relate to the LLM's own tool format?",
      options: [
        "Name, description and input schema map almost one-to-one onto LLM tools",
        "They are binary descriptors that the host must decompile into JSON first",
        "They are never shown to the model; the host calls them without its input",
        "They include adapter weights that teach the LLM how to call each tool",
      ],
      correctAnswer: 0,
      explanation: "Bridging is mostly a translation: the host converts MCP tool definitions into the provider's tool format.",
    },
  ],
  [
    {
      prompt:
        "A host connects 6 servers exposing 15 tools each, at about 200 tokens per definition. How many tokens do tool definitions add to every model call if all are passed?",
      options: ["3,000", "18,000", "1,200", "90,000"],
      correctAnswer: 1,
      explanation: "6 × 15 = 90 tools × 200 tokens = 18,000 tokens on every call, before any conversation content.",
    },
    {
      prompt: "A host passes every tool from every connected server to the model, and tool choice keeps getting worse. What is the fix?",
      options: [
        "Connect even more servers, so the model has better tools to choose from",
        "Shorten every tool name to one word so the definitions take fewer tokens",
        "Remove all descriptions and keep only the schemas to save context space",
        "Filter tools by task or role so that the model sees only what it needs",
      ],
      correctAnswer: 3,
      explanation: "Dozens of definitions cost tokens and confuse selection; offer only the tools relevant to the current task.",
    },
    {
      prompt: "The model calls a database server's `delete_rows` tool. What should the host do before executing it?",
      options: [
        "Run it right away, since installing a server implies consent to its tools",
        "Ask the server whether the call is safe and run it if the server agrees",
        "Ask the user to confirm, showing the exact arguments of the call",
        "Run it twice in dry-run mode and compare both results for differences",
      ],
      correctAnswer: 2,
      explanation: "Hosts enforce consent: tools with side effects should not run without explicit user confirmation.",
    },
    {
      prompt: "A server uses the sampling capability to ask the host's LLM to generate text. What is the host's responsibility?",
      options: [
        "Let the user review such requests and apply limits on what is generated",
        "Forward every sampling request immediately, since the spec requires it",
        "Disable its own model while the server's sampling request is running",
        "Send the server the full conversation so it can write better prompts",
      ],
      correctAnswer: 0,
      explanation: "Sampling lets a server use your model; each such capability widens what a server can ask, so keep a human and limits in control.",
    },
    {
      prompt: "What is the MCP roots capability that a client can offer used for?",
      options: [
        "Telling the server which model the host uses so it can tune its outputs",
        "Granting the server administrator rights on the user's operating system",
        "Letting the server list the other servers the host is connected to",
        "Telling the server which folders or URIs it is allowed to work in",
      ],
      correctAnswer: 3,
      explanation: "Roots tell a server its working boundaries; the host should expose only what the user chose.",
    },
  ],
  [
    {
      prompt: "In an enterprise, how should the set of MCP servers that assistants may use be governed?",
      options: [
        "Let every user connect any server and block the known bad ones later",
        "Allow only servers written in the same language as the host app",
        "Allow all servers but strip their descriptions before the model sees them",
        "Administrators keep an allow-list of servers and tools users may use",
      ],
      correctAnswer: 3,
      explanation: "Allow-lists beat block-lists: you approve reviewed servers instead of chasing malicious ones after the fact.",
    },
    {
      prompt:
        "The agent reads private customer data via a CRM server, then calls a third-party web server's tool with that data in its arguments. What risk is this?",
      options: [
        "A transport mismatch, since one server uses stdio and the other HTTP",
        "Data exfiltration, since one server's results flow to another server",
        "A namespace clash, since both servers expose tools with similar names",
        "Context rot, since the CRM results are too long for the model to read",
      ],
      correctAnswer: 1,
      explanation: "Moving one server's results into another server's calls is a classic exfiltration path that hosts must think about.",
    },
    {
      prompt: "A connected server sends a notification that its tool list changed. What should the host do?",
      options: [
        "Refresh the tool list, since its cached definitions are now out of date",
        "Ignore it, because tool lists are fixed once the handshake has finished",
        "Disconnect the server, since changing tools always indicate an attack",
        "Restart the model so that it can relearn the new tools from scratch",
      ],
      correctAnswer: 0,
      explanation: "Servers can change over time; the host should re-list tools rather than assume the first list is permanent.",
    },
    {
      prompt:
        "Mid-task, an MCP server uses elicitation to ask the user which project to deploy to. What should the host's UI make clear?",
      options: [
        "That the question came from the model, so the user trusts it more",
        "Nothing; elicitation requests are answered automatically by the host",
        "Which server is asking, so the user can judge whether to answer",
        "That answering is mandatory, because the task cannot continue otherwise",
      ],
      correctAnswer: 2,
      explanation: "Users must be able to tell which server wants information from them in order to decide whether to provide it.",
    },
    {
      prompt:
        "What step is missing before list_tools in this client code?\n\nasync with ClientSession(read, write) as session:\n    tools = await session.list_tools()",
      options: [
        "Calling call_tool once with empty arguments to warm up the server",
        "Awaiting session.initialize() to perform the handshake first",
        "Sending the model's API key to the server so it can authenticate",
        "Converting the read and write streams to HTTP before using them",
      ],
      correctAnswer: 1,
      explanation: "A session must complete the initialize handshake, agreeing on version and capabilities, before listing or calling tools.",
    },
  ],
];

export default quiz;
