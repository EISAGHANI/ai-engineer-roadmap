import type { CustomQuiz } from "../types";

/**
 * Quantization (llm-18): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's Quantization concept and deep dive, Hugging Face Transformers docs (Quantization overview),
 * Frantar et al., 2022 (GPTQ, arXiv:2210.17323), Lin et al., 2023 (AWQ, arXiv:2306.00978), llama.cpp GGUF docs.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "Using parameters × bits ÷ 8, roughly how much memory do the weights of a 32B-parameter model need at 4 bits per weight?",
      options: ["8 GB", "32 GB", "16 GB", "64 GB"],
      correctAnswer: 2,
      explanation: "32 × 10⁹ × 4 bits ÷ 8 = 16 × 10⁹ bytes ≈ 16 GB, a quarter of the 64 GB needed at 16-bit, before KV cache and overhead.",
    },
    {
      prompt: "4-bit quantization gives only 16 possible values. Why do block-wise schemes give each block of 32 to 128 weights its own scale factor?",
      options: [
        "So the 16 levels stretch to each block's own range, keeping rounding error small",
        "So each block can be stored in a different file and loaded only when needed",
        "So blocks with large values can be skipped entirely during the forward pass",
        "So that the model can switch between 4-bit and 16-bit blocks during decoding",
      ],
      correctAnswer: 0,
      explanation: "Weight ranges vary across a matrix; a local scale fits the few levels to each block, which is why 4-bit loses far less than the bit count suggests.",
    },
    {
      prompt: "Why does quantizing weights usually make token generation faster, not only smaller?",
      options: [
        "Integer arithmetic skips the attention step, which saves most of the time",
        "Quantized models generate several tokens per forward pass instead of one",
        "Quantized models use a shorter context, so each step attends to fewer tokens",
        "Decoding is limited by memory bandwidth, and fewer bytes must be read per step",
      ],
      correctAnswer: 3,
      explanation: "Each decode step reads all weights; at 4 bits there are about four times fewer bytes to move than at 16 bits.",
    },
    {
      prompt: "What distinguishes a method like GPTQ from simply rounding every weight to the nearest 4-bit level?",
      options: [
        "It retrains the whole model in 4-bit on the full pretraining dataset",
        "It uses calibration data to pick roundings that keep layer outputs close",
        "It keeps every weight in 16-bit but stores the activations in 4-bit",
        "It removes the least used layers instead of reducing numeric precision",
      ],
      correctAnswer: 1,
      explanation: "GPTQ is post-training: it uses a small calibration set to choose roundings that minimise the error in each layer's output, not just per weight.",
    },
    {
      prompt: "A 7B model has 14 GB of fp16 weights, so 4-bit should be 3.5 GB. Why are common 4-bit GGUF files of such models noticeably larger than 3.5 GB?",
      options: [
        "GGUF files also contain the training data used to calibrate the model",
        "GGUF stores every weight twice, once quantized and once at full precision",
        "Per-block scales and some layers kept at higher precision add overhead",
        "4-bit files are padded to the next power of two for faster loading",
      ],
      correctAnswer: 2,
      explanation: "Scale factors cost extra bits per weight, and sensitive tensors such as embeddings are often kept at higher precision.",
    },
  ],
  [
    {
      prompt: "You want to run an open model locally on a laptop without a data-centre GPU. Which quantization format and tooling is the usual fit?",
      options: [
        "GGUF models run with llama.cpp or Ollama",
        "FP8 models served with a multi-GPU cluster",
        "bitsandbytes 4-bit inside a training loop",
        "Unquantized fp32 checkpoints on the CPU",
      ],
      correctAnswer: 0,
      explanation: "GGUF is the single-file format of llama.cpp, used by Ollama and LM Studio for local CPU and Apple-silicon inference.",
    },
    {
      prompt: "What idea is AWQ (activation-aware weight quantization) built on?",
      options: [
        "Quantizing activations to 2 bits while keeping all the weights at 16-bit",
        "Using activation statistics to protect the most important weights",
        "Removing weights that receive zero activation on a calibration set",
        "Training a second small model to predict activations from weights",
      ],
      correctAnswer: 1,
      explanation: "A small share of weights matters most for outputs; AWQ identifies them from activation statistics and preserves their precision.",
    },
    {
      prompt: "Your GPU fits either an 8B model in 16-bit or a 32B model in 4-bit. Which is often the better starting choice, and what is the caveat?",
      options: [
        "The 8B model, since 16-bit always beats any 4-bit model on quality",
        "Neither, since mixing sizes and precisions makes evaluation invalid",
        "The 8B model, since 4-bit models cannot follow instructions reliably",
        "The 32B model at 4-bit often wins, but verify on your own task",
      ],
      correctAnswer: 3,
      explanation: "A larger model at 4-bit frequently outperforms a smaller one at full precision, but sensitivity varies, so evaluate on your own data.",
    },
    {
      prompt: "After quantizing a model to 4-bit, which kinds of tasks deserve extra attention in your evaluation?",
      options: [
        "Short English chit-chat, which is most sensitive to lost precision",
        "Tasks with very short prompts, which use the most quantized layers",
        "Maths, code, long-context recall and non-English text",
        "Classification with few labels, which fails first in nearly every model",
      ],
      correctAnswer: 2,
      explanation: "Precision-heavy and less common capabilities tend to degrade first; general chat often hides those losses.",
    },
    {
      prompt:
        "You have a single 48 GB GPU and a 70B-parameter model. Considering weights alone (16-bit ≈ 140 GB), which precision could fit?",
      options: ["16-bit only", "8-bit or 4-bit", "None of them", "4-bit only"],
      correctAnswer: 3,
      explanation: "8-bit needs about 70 GB; 4-bit about 35-40 GB fits, leaving a little room for the KV cache, which must still be budgeted.",
    },
  ],
  [
    {
      prompt: "A 4-bit model scores almost the same as the full model on a public leaderboard, but your extraction pipeline's error rate doubles. What was the mistake?",
      options: [
        "Trusting general benchmarks instead of testing on your own eval set",
        "Using a leaderboard that only tests models at a higher temperature",
        "Running the extraction prompts in English instead of in the model's format",
        "Comparing scores before the quantized model's cache had warmed up",
      ],
      correctAnswer: 0,
      explanation: "Quality loss differs per task; run the same eval set on the quantized and full-precision versions before choosing.",
    },
    {
      prompt: "A team moves to a 4-bit model to save memory, raises the context to 64k tokens for many users, and still hits out-of-memory errors. Why?",
      options: [
        "4-bit weights expand back to 16-bit permanently once they are loaded",
        "Quantized models need a separate copy of the weights for every user",
        "The KV cache grows with context and users, and was not part of the saving",
        "Long contexts force the model to switch to 8-bit mode automatically",
      ],
      correctAnswer: 2,
      explanation: "Weight quantization does not shrink the KV cache; size memory for cache, activations and overhead, or quantize the cache too.",
    },
    {
      prompt: "A pipeline quantizes a model, fine-tunes it, merges and quantizes again, then ships. Users report subtle quality drops. What process step was missing?",
      options: [
        "Running the same quantization method twice to cancel out the errors",
        "Evaluating after each step, since every conversion can shift quality",
        "Converting the final model to fp32 to restore any precision that was lost",
        "Fine-tuning for more epochs to make up for the first quantization",
      ],
      correctAnswer: 1,
      explanation: "Each quantization or merge can change behaviour slightly; measure after every step so you know where quality was lost.",
    },
    {
      prompt: "A team serves a model to many users by loading it with bitsandbytes 4-bit in plain transformers. Throughput is disappointing. What is the usual alternative?",
      options: [
        "Switch to 2-bit bitsandbytes, which runs twice as fast as 4-bit",
        "Load the model in fp32, since serving engines are optimised for it",
        "Run GGUF on the CPU, which beats GPUs for multi-user serving",
        "Serve an AWQ, GPTQ or FP8 model with an engine such as vLLM",
      ],
      correctAnswer: 3,
      explanation: "bitsandbytes is convenient for loading and QLoRA training but not always fastest for serving; serving engines support optimised formats.",
    },
    {
      prompt: "To fit a larger model, a team quantizes it to 2 bits per weight without further evaluation. What is the likely outcome?",
      options: [
        "Quality is unchanged, because block scales fully recover the lost precision",
        "Quality often drops sharply, since below about 4 bits most models degrade fast",
        "Memory use rises, since 2-bit formats store an extra 16-bit copy for safety",
        "The model runs slower but more accurately than the 4-bit version",
      ],
      correctAnswer: 1,
      explanation: "Down to about 4 bits the loss is usually small; below that it tends to fall off quickly, so do not ship without strong evidence.",
    },
  ],
];

export default quiz;
