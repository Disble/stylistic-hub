# Third-party notices

Stylistic Hub's voice input for Pi runs on this computer with the components below. The hub ships the engine; it
downloads the speech model once, on first use, and never bundles it.

## NVIDIA Parakeet TDT 0.6B v3 (speech model)

- Parakeet TDT 0.6B v3 by NVIDIA, licensed under [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/).
  Source: <https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3>.
- The int8 export for sherpa-onnx is by csukuangfj:
  <https://huggingface.co/csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8>, pinned at commit
  `2bda32ec70b097a55adaa07d9a7173915b43cc78`.
- Changes: the model was converted to ONNX and quantized to int8 by that export; the hub does not modify it further.
  That export carries no license text of its own, so the license is taken from NVIDIA's model.

## sherpa-onnx (speech recognition engine)

- `sherpa-onnx-node` and `sherpa-onnx-win-x64` 1.13.8 by the Next-gen Kaldi / k2-fsa project, licensed under the
  [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Source: <https://github.com/k2-fsa/sherpa-onnx>.
- The Windows package bundles ONNX Runtime by Microsoft, licensed under the MIT License:
  <https://github.com/microsoft/onnxruntime>.

## Product logos

The hub shows the logos of the apps its modules work in, to say which app a module belongs to. It claims no
affiliation with their owners.

- Microsoft Word is a trademark of Microsoft Corporation. The colour icon `src/renderer/assets/brands/word.svg` is
  Microsoft's Word product icon from its Fluent brand icons; the one-colour mark in `src/renderer/ui/brand-marks/`
  is from [Simple Icons](https://simpleicons.org/) (CC0 1.0).
- Obsidian is a trademark of Dynalist Inc. The colour logo `src/renderer/assets/brands/obsidian.svg` is from
  <https://obsidian.md>; the one-colour mark in `src/renderer/ui/brand-marks/` is from Simple Icons (CC0 1.0).
