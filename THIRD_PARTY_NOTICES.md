# Third-party notices

Stylistic Hub's voice input for Pi runs on this computer with the components below. The hub ships the engine; it
downloads the speech model once, on first use, and never bundles it.

## Parakeet Ultra (speech model)

- [Moondream Parakeet Ultra](https://huggingface.co/moondream/parakeet-ultra) is post-trained from
  [NVIDIA Parakeet TDT 0.6B v3](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3), under
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [Handy Computer](https://huggingface.co/handy-computer/parakeet-ultra-gguf) converted it to GGUF and
  quantized it to Q8_0. The Hub uses their file unmodified at revision
  `39eeb55181f0d354fd934f06e92fd8d5037fed8e`.

## Silero VAD (speech detection model)

- [Silero VAD](https://github.com/snakers4/silero-vad) 6.2, Copyright (c) 2020-present Silero Team, under the MIT
  License. [Handy Computer](https://huggingface.co/handy-computer/silero-vad-v6.2-gguf) converted it to GGUF; the Hub
  uses their file unmodified at revision `a9b2d61c20ae4ddf3644edb34969e8185a485448`.

## Voice engine

- [transcribe.cpp](https://github.com/handy-computer/transcribe.cpp) 0.4.0 (MIT). The Windows package
  includes the license texts for transcribe.cpp, ggml, miniz and Silero VAD in its `licenses/` directory.
- [Koffi](https://koffi.dev/) (MIT), the native bindings, ships with its license in `koffi/LICENSE.txt`.

## Product logos

The hub shows the logos of the apps its modules work in, to say which app a module belongs to. It claims no
affiliation with their owners.

- Microsoft Word is a trademark of Microsoft Corporation. The colour icon `src/renderer/assets/brands/word.svg` is
  Microsoft's Word product icon from its Fluent brand icons; the one-colour mark in `src/renderer/ui/brand-marks/`
  is from [Simple Icons](https://simpleicons.org/) (CC0 1.0).
- Obsidian is a trademark of Dynalist Inc. The colour logo `src/renderer/assets/brands/obsidian.svg` is from
  <https://obsidian.md>; the one-colour mark in `src/renderer/ui/brand-marks/` is from Simple Icons (CC0 1.0).
