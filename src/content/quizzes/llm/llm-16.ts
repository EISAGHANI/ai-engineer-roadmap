import type { CustomQuiz } from "../types";

/**
 * Fine-tuning with LoRA (llm-16): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's Fine-tuning with LoRA concept and deep dive, Hugging Face PEFT docs (LoRA),
 * Hu et al., 2021 (LoRA: Low-Rank Adaptation of Large Language Models, arXiv:2106.09685).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "What does LoRA actually train when it fine-tunes a weight matrix W?",
      options: [
        "A copy of W in lower precision, which replaces the original after training",
        "A random subset of W's entries, while all of the other entries stay completely frozen",
        "Two thin matrices B and A whose product is a low-rank update added to frozen W",
        "Only the bias vectors of each layer, while every weight matrix stays frozen",
      ],
      correctAnswer: 2,
      explanation: "W stays frozen; the layer computes W·x plus a scaled B·A·x, and only A (r × d) and B (d × r) receive gradients.",
    },
    {
      prompt:
        "A 4,096 × 4,096 projection gets a LoRA adapter with rank r = 16 (A is 16 × 4,096, B is 4,096 × 16). How many trainable parameters does this adapter add?",
      options: ["65,536", "262,144", "16,777,216", "131,072"],
      correctAnswer: 3,
      explanation: "2 × 16 × 4,096 = 131,072, about 0.8% of the 16,777,216 weights in the full matrix.",
    },
    {
      prompt: "LoRA initialises B to zero and A randomly. What does this achieve at the start of training?",
      options: [
        "The update B·A is zero, so training starts exactly from the base model's behaviour",
        "Half of the layers are disabled, which halves the memory needed for the first epoch",
        "The model forgets its pretraining, so it can learn the new task without interference",
        "The learning rate is effectively zero, which protects the base model from any change",
      ],
      correctAnswer: 0,
      explanation: "With B = 0 the product B·A adds nothing, so the adapted model starts identical to the base model and gradients still flow to B.",
    },
    {
      prompt: "After training, you merge the adapter into the base weights. What is the main benefit for serving?",
      options: [
        "The merged model needs noticeably less GPU memory than the original base model",
        "W + scaled B·A is one normal matrix, so inference adds no extra latency",
        "The merged model can then be fine-tuned again without any new data",
        "Merging converts the model to 4-bit, which speeds up every request",
      ],
      correctAnswer: 1,
      explanation: "Merging folds the update into W (merge_and_unload in PEFT), giving a standard model with the same size and speed as the base.",
    },
    {
      prompt: "Why is a saved LoRA adapter typically only a few megabytes, while the base model is many gigabytes?",
      options: [
        "Adapters are compressed with a lossless codec that full models cannot use",
        "Adapters store only the layers that changed most during training",
        "Adapters store the training data, which is far smaller than the weights",
        "Only the small A and B matrices are saved, not the frozen base weights",
      ],
      correctAnswer: 3,
      explanation: "The trainable part is usually well under 1% of the model, and only that part needs to be saved; the base model is reused as is.",
    },
  ],
  [
    {
      prompt: "An assistant must answer questions about a product catalogue that changes every week. Is LoRA fine-tuning the right tool for keeping it current?",
      options: [
        "No: changing facts belong in retrieval, as fine-tuning memorises facts poorly",
        "Yes: a weekly LoRA run is the standard, reliable way to add new product facts",
        "Yes: LoRA stores facts in the adapter, which can be swapped each week",
        "No: LoRA can only change output format, never what the model says",
      ],
      correctAnswer: 0,
      explanation: "Fine-tuning teaches behaviour, style and narrow skills well and new facts poorly; facts that change belong in RAG.",
    },
    {
      prompt:
        "A prompt carries 40 few-shot examples on every call to keep a strict output format, and the input tokens dominate the bill. How can LoRA help?",
      options: [
        "LoRA compresses the examples into fewer tokens at request time",
        "LoRA caches the examples on the GPU, so that they are no longer billed at all",
        "Training on the examples bakes in the format, so the prompt can shrink",
        "LoRA lets the model read all 40 examples in one parallel pass",
      ],
      correctAnswer: 2,
      explanation: "Moving a stable pattern from the prompt into weights is a classic fine-tuning win: shorter prompts, lower cost, consistent format.",
    },
    {
      prompt: "You raise the LoRA rank from r = 16 to r = 64 on the same target modules. What changes?",
      options: [
        "The base model's weights grow four times larger after merging",
        "The adapter has four times the parameters and more capacity",
        "Training becomes four times faster because the update is richer",
        "The context window grows, since rank sets the sequence length",
      ],
      correctAnswer: 1,
      explanation: "Parameters per adapted matrix are 2 × r × d, so 4× the rank means 4× the parameters; small ranks are often enough for style and format.",
    },
    {
      prompt: "What is the trade-off of targeting all linear layers (attention and MLP) instead of only the attention projections?",
      options: [
        "Lower memory use, but the adapter can no longer be merged into the base",
        "Faster training, but the model loses its ability to follow instructions",
        "Identical capacity, but the saved adapter is in a different file format",
        "More capacity to adapt, at the cost of more trainable parameters",
      ],
      correctAnswer: 3,
      explanation: "Every additional target module gets its own A and B, adding capacity and parameters; MLP layers hold most of a model's weights.",
    },
    {
      prompt: "A platform offers a separate fine-tune to each of 200 customers on the same open base model. What is the efficient serving design?",
      options: [
        "Merge each adapter and run 200 full model copies on separate GPUs",
        "Train one shared adapter on all customers' data and serve it to everyone",
        "Keep one base model in memory and load each customer's adapter per request",
        "Quantize the base model to 1 bit so 200 copies fit on a single GPU",
      ],
      correctAnswer: 2,
      explanation: "Engines such as vLLM can serve many small adapters on one copy of the large weights, choosing the adapter per request.",
    },
  ],
  [
    {
      prompt:
        "A LoRA fine-tune improves the target task, but later users report it follows unrelated instructions worse than before. What practice would have caught this?",
      options: [
        "Comparing base and adapter on held-out evals of the task and general behaviour",
        "Training for more epochs, so that the adapter can learn general behaviour too",
        "Raising the rank, since low ranks always damage unrelated capabilities",
        "Merging the adapter, since unmerged adapters change unrelated behaviour",
      ],
      correctAnswer: 0,
      explanation: "Fine-tuning can quietly degrade untested behaviour; always compare base vs adapter on a held-out set that covers both.",
    },
    {
      prompt:
        "Team A trains on 300 carefully reviewed, consistent examples; team B on 5,000 scraped examples with mixed styles and errors. Which usually produces the better adapter, and why?",
      options: [
        "Team B, because LoRA needs thousands of examples to change any behaviour",
        "Team B, because the noise acts as regularisation and prevents overfitting",
        "Team A, because LoRA can only train on fewer than 1,000 examples at once",
        "Team A, because data quality matters far more than quantity for LoRA",
      ],
      correctAnswer: 3,
      explanation: "The model learns whatever the data shows, errors included; a few hundred clean, consistent examples beat thousands of noisy ones.",
    },
    {
      prompt:
        "Training loss keeps falling over 10 epochs on 400 examples, but eval loss starts rising after epoch 2 and outputs repeat training phrases. What is happening?",
      options: [
        "The rank is too low, so the adapter cannot learn the training set fully",
        "The adapter is overfitting the small dataset; use fewer epochs or early stopping",
        "The base model is updating its frozen weights, which drift after epoch 2",
        "The eval set is broken, since eval loss cannot rise while training loss falls",
      ],
      correctAnswer: 1,
      explanation: "Too many epochs on a small dataset makes the adapter memorise; watch eval loss each epoch and stop when it turns upward.",
    },
    {
      prompt:
        "The update is scaled by lora_alpha / r. A config uses r = 16 and lora_alpha = 32. A teammate raises r to 64 but leaves lora_alpha at 32. What happens to the scaling factor?",
      options: ["It stays exactly at 2", "It rises from 2 to 8", "It falls from 2 to 0.5", "It falls from 2 to 1.0"],
      correctAnswer: 2,
      explanation: "32 / 16 = 2 before, 32 / 64 = 0.5 after: the update is applied four times more weakly, which is why many recipes tie alpha to r.",
    },
    {
      prompt:
        "A team fine-tunes a LoRA adapter on its 300-page product manual. The model now sounds like the manual but still gets specific specs wrong. Why?",
      options: [
        "The adapter was merged, which erases facts learned during fine-tuning",
        "Fine-tuning captures style and behaviour well but stores new facts poorly",
        "The manual was too short; LoRA memorises facts reliably from about 3,000 pages",
        "The temperature was too low, so the model could not recall the specs",
      ],
      correctAnswer: 1,
      explanation: "Fine-tuning shifts behaviour and tone; for reliable facts, retrieve the relevant manual sections at request time.",
    },
  ],
];

export default quiz;
