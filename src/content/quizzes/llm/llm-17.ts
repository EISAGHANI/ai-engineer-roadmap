import type { CustomQuiz } from "../types";

/**
 * QLoRA (llm-17): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's QLoRA concept and deep dive, Hugging Face docs (bitsandbytes, PEFT, TRL),
 * Dettmers et al., 2023 (QLoRA: Efficient Finetuning of Quantized LLMs, arXiv:2305.14314).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "What is the core recipe of QLoRA?",
      options: [
        "Train all weights in 4-bit, then convert the finished model back to 16-bit",
        "Freeze a 4-bit base model and train 16-bit LoRA adapters on top of it",
        "Train LoRA adapters in 4-bit on a 16-bit base, then merge them in 4-bit",
        "Quantize the training data to 4 bits so that each batch takes less memory",
      ],
      correctAnswer: 1,
      explanation:
        "The base weights are stored in 4-bit and never updated; gradients flow through them into higher-precision LoRA adapters.",
    },
    {
      prompt: "Why does QLoRA use the 4-bit NormalFloat (NF4) data type rather than plain 4-bit integers?",
      options: [
        "NF4 is designed for roughly normally distributed weights, so it stores them more accurately",
        "NF4 uses floating-point hardware that runs twice as fast as the integer units on every GPU",
        "NF4 stores 4 values per byte instead of 2, which halves memory compared with INT4",
        "NF4 lets the frozen weights be updated during training, unlike INT4 weights",
      ],
      correctAnswer: 0,
      explanation:
        "Pretrained weights are roughly normally distributed; NF4 places its 16 levels to match that shape, losing less information than evenly spaced integers.",
    },
    {
      prompt: "What does 'double quantization' refer to in QLoRA?",
      options: [
        "Quantizing the model twice in a row to reach 2 bits per weight",
        "Quantizing both the weights and the training data to 4 bits",
        "Quantizing the adapters as well as the base weights after training",
        "Quantizing the scaling constants that the weight quantization uses",
      ],
      correctAnswer: 3,
      explanation: "Each block of weights has a scale constant; quantizing those constants too saves a little more memory per parameter.",
    },
    {
      prompt: "What problem do paged optimizers solve during QLoRA training?",
      options: [
        "They split the optimizer across several GPUs so no single card is full",
        "They store optimizer state in 2 bits, which removes it from GPU memory",
        "They move optimizer state between GPU and CPU memory to survive memory spikes",
        "They skip optimizer updates on steps where memory usage is unusually high",
      ],
      correctAnswer: 2,
      explanation: "Paging lets optimizer state spill to CPU memory when a spike would otherwise crash training with an out-of-memory error.",
    },
    {
      prompt: "Why is each QLoRA training step slower than a plain LoRA step on a 16-bit base?",
      options: [
        "4-bit weights are dequantized on the fly to 16-bit for every computation",
        "4-bit weights need twice as many layers to keep the same accuracy",
        "Adapters must be re-quantized after every single step, which takes extra time",
        "QLoRA uses a smaller batch size by design, which halves throughput",
      ],
      correctAnswer: 0,
      explanation: "Memory is saved in storage, but compute still runs in 16-bit, so weights are expanded on each pass, costing time.",
    },
  ],
  [
    {
      prompt: "Roughly how much memory do the frozen weights of an 8B-parameter model take when loaded for QLoRA in 4-bit NF4, compared with about 16 GB in bf16?",
      options: ["About 1-2 GB", "About 8-10 GB", "About 12-14 GB", "About 5-6 GB"],
      correctAnswer: 3,
      explanation:
        "8 × 10⁹ weights × 4 bits ≈ 4 GB, plus scaling constants and layers kept in higher precision, gives roughly 5-6 GB.",
    },
    {
      prompt: "You have one 24 GB GPU and want to fine-tune an 8B open model. Which approach is realistic on that hardware?",
      options: [
        "Full fine-tuning in mixed precision with a standard Adam optimizer",
        "Plain LoRA with the frozen base loaded in bf16 and a large batch",
        "QLoRA with a 4-bit base model and LoRA adapters",
        "Full fine-tuning in 4-bit with paged optimizers",
      ],
      correctAnswer: 2,
      explanation:
        "Full fine-tuning needs well over 100 GB and a bf16 base alone takes about 16 GB; QLoRA's 5-6 GB base leaves room for adapters and activations.",
    },
    {
      prompt: "Your 8B model fits comfortably in bf16 on an 80 GB GPU with room for LoRA training. Why might plain LoRA be the better choice than QLoRA here?",
      options: [
        "QLoRA cannot train models smaller than 13B parameters",
        "Plain LoRA trains faster and avoids the 4-bit quality risk",
        "Plain LoRA adapters are smaller files than QLoRA adapters",
        "QLoRA requires the 80 GB GPU to be split into partitions",
      ],
      correctAnswer: 1,
      explanation: "QLoRA trades speed for memory; when memory is not the constraint, plain LoRA is simpler, faster and easier to deploy.",
    },
    {
      prompt: "Why does full fine-tuning of an 8B model need so much more memory than LoRA or QLoRA?",
      options: [
        "Full fine-tuning keeps two copies of the training data on the GPU",
        "Full fine-tuning must load the model in fp64 to avoid rounding errors",
        "Full fine-tuning requires a longer context window during training",
        "It stores gradients and optimizer state for every one of the 8B weights",
      ],
      correctAnswer: 3,
      explanation: "Adam-style training keeps gradients and moment estimates per trained parameter; LoRA needs them only for the small adapters.",
    },
    {
      prompt:
        "A QLoRA config sets per_device_train_batch_size=2 and gradient_accumulation_steps=8 on one GPU. What effective batch size does each optimizer step use, and why do this?",
      options: [
        "16, accumulating gradients over 8 small batches to save memory",
        "10, since accumulation adds the two settings together each step",
        "2, since accumulation only affects logging and not the updates",
        "8, since the batch size setting is ignored when accumulation is on",
      ],
      correctAnswer: 0,
      explanation: "2 × 8 = 16 examples per update; only 2 sit in memory at a time, which keeps activation memory low on a single GPU.",
    },
  ],
  [
    {
      prompt: "After QLoRA training, why should the adapter be merged into a 16-bit copy of the base model rather than into the 4-bit weights?",
      options: [
        "4-bit weights cannot be loaded again once the training run has finished",
        "Merging into 4-bit doubles the file size because of stored scales",
        "Rounding to 4-bit levels can erase the small update and lose accuracy",
        "The adapter was trained in 4-bit, so it only matches 16-bit weights",
      ],
      correctAnswer: 2,
      explanation: "The adapter's corrections are small; adding them to coarse 4-bit values rounds much of them away. Merge in full precision, then quantize.",
    },
    {
      prompt: "Which deployment sequence after QLoRA training is recommended?",
      options: [
        "Merge into the 4-bit base, then serve it directly without any evaluation",
        "Merge into a 16-bit base, evaluate, quantize for serving, evaluate again",
        "Quantize the adapter to 4-bit, merge it, then evaluate once at the end",
        "Serve the 4-bit training checkpoint as is, since it is already quantized",
      ],
      correctAnswer: 1,
      explanation: "Each step can shift quality slightly, so merge in full precision, compare with the base model, quantize, and re-run the eval.",
    },
    {
      prompt: "The QLoRA paper reported quality close to 16-bit LoRA. What should a team still do before shipping a QLoRA fine-tune?",
      options: [
        "Nothing, since the paper shows that 4-bit training has no quality cost",
        "Retrain the adapter in 16-bit, since QLoRA results never transfer",
        "Double the LoRA rank to make up for the 4-bit quantization loss",
        "Evaluate it on their own held-out set against the base model",
      ],
      correctAnswer: 3,
      explanation: "Results close to 16-bit on benchmarks do not guarantee your task; a small quality risk from the 4-bit base must be measured.",
    },
    {
      prompt:
        "A QLoRA script calls prepare_model_for_kbit_training(model), which enables gradient checkpointing. What does gradient checkpointing trade?",
      options: [
        "It recomputes activations in the backward pass to save memory, costing time",
        "It saves the model to disk after each step, costing disk space for safety",
        "It skips gradients for half of the layers, costing accuracy for faster steps",
        "It stores gradients in 4-bit, costing precision for a smaller optimizer",
      ],
      correctAnswer: 0,
      explanation: "Instead of keeping every activation for the backward pass, some are recomputed when needed: less memory, more compute.",
    },
    {
      prompt:
        "QLoRA training of an 8B model on a 24 GB GPU runs fine at 1,024-token sequences but runs out of memory at 8,192 tokens. Why, given the base is only 5-6 GB?",
      options: [
        "Longer sequences force the base model to be reloaded in 16-bit",
        "The adapter's parameter count grows with the sequence length",
        "Activation memory grows with sequence length and batch size",
        "Paged optimizers are disabled automatically for long sequences",
      ],
      correctAnswer: 2,
      explanation: "Weights are fixed, but activations scale with tokens per batch; shorten sequences, lower the batch size or use more accumulation.",
    },
  ],
];

export default quiz;
