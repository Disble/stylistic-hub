# Stylistic Hub changelog

## [1.18.0](https://github.com/Disble/stylistic-hub/compare/hub-v1.17.0...hub-v1.18.0) (2027-01-02)

### Features

* **inquiry:** open every dlexa section from the editorial chat ([a53d378](https://github.com/Disble/stylistic-hub/commit/a53d3781ebfec3867286e9cdd943730b15c62486))

## [1.18.0-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.17.0...hub-v1.18.0-beta.1) (2027-01-01)

### Features

* **inquiry:** open every dlexa section from the editorial chat ([a53d378](https://github.com/Disble/stylistic-hub/commit/a53d3781ebfec3867286e9cdd943730b15c62486))

## [1.17.0](https://github.com/Disble/stylistic-hub/compare/hub-v1.16.0...hub-v1.17.0) (2027-01-01)

### Features

* **api:** check scoped inquiry access without calling the model ([a76fa9c](https://github.com/Disble/stylistic-hub/commit/a76fa9ceb219d1e9e19a28b343881bd749992378))
* **api:** serve editorial inquiries behind their own module scope ([7abfe78](https://github.com/Disble/stylistic-hub/commit/7abfe78d3a77f939b50ce6093dec411ff7931a9f))
* **api:** serve live inquiry steps and the models a question can use ([2b3eabf](https://github.com/Disble/stylistic-hub/commit/2b3eabfe3a37dcaa17a342b68075a44903cdbbe4))
* **feedback:** record the final wording the author decided on ([3dc3a6f](https://github.com/Disble/stylistic-hub/commit/3dc3a6f63f1fba71c897bbf6761132aaa13155fc))
* **feedback:** record when an editorial suggestion was consulted ([a084353](https://github.com/Disble/stylistic-hub/commit/a084353c21cd8c467e5c25fbe3393dce090f7e2e))
* **inquiry:** answer briefly and limit web searches per question ([5f465ae](https://github.com/Disble/stylistic-hub/commit/5f465aede5148aab5cb51f92fb193365af8f0360))
* **inquiry:** answer questions about a suggestion and keep the completed turns ([5500cd7](https://github.com/Disble/stylistic-hub/commit/5500cd7b4d69cd79c6feaf49052254b46e6a8e3d))
* **inquiry:** consult the RAE and answer with numbered sources ([1cb6eba](https://github.com/Disble/stylistic-hub/commit/1cb6ebac74a5dc7fb6e4edfb30900e779d1c4a6a))
* **inquiry:** let answers use bold and italic only ([f192919](https://github.com/Disble/stylistic-hub/commit/f192919bb20d4122802d38c11c0e5f84de504da6))
* **inquiry:** let the investigator call tools through the model port ([f693b9e](https://github.com/Disble/stylistic-hub/commit/f693b9e66c0308c3992e6b9301c80d0208ce8c6f))
* **inquiry:** offer live answers and manual cancellation ([598615b](https://github.com/Disble/stylistic-hub/commit/598615bc97b8cf3f4fde12dc08b1a8d42c8a6986))
* **inquiry:** offer structured alternatives to clients that ask for them ([6970cde](https://github.com/Disble/stylistic-hub/commit/6970cded9684e131b51b46c546de81c383a07364))
* **inquiry:** search the web only for questions the author allows ([e878272](https://github.com/Disble/stylistic-hub/commit/e878272e9f41cdede45c1fdf10c9c8a8d8b7fd2c))
* **inquiry:** ship the dlexa executable with the hub ([95d4dee](https://github.com/Disble/stylistic-hub/commit/95d4deefa845626cdb2b21177fde2be8dc809ecb))
* **inquiry:** time each step of a question and quote its sources ([270173b](https://github.com/Disble/stylistic-hub/commit/270173bcc6141cebeddc615c5d7fe2e02a006129))
* **llm:** report model rounds and tool calls, and let one call name its model ([4005fc3](https://github.com/Disble/stylistic-hub/commit/4005fc35f9bd98b989c04dfda92aa4881e52a9d2))
* **mcp:** read the whole record of an experiment test ([25b0660](https://github.com/Disble/stylistic-hub/commit/25b06607494523d4649513f08f66f78d6effea11))
* **settings:** keep an optional Exa key for web searches ([848b143](https://github.com/Disble/stylistic-hub/commit/848b14339c0811d38bfb3b079a8a2717e5088b02))

### Bug Fixes

* **api:** keep the published inquiry requests in the contract ([ecbdc37](https://github.com/Disble/stylistic-hub/commit/ecbdc370a628926750bdc0e53386fc8e642ab034))
* **inquiry:** answer availability in time and resume the right lookup ([04cf4b4](https://github.com/Disble/stylistic-hub/commit/04cf4b49220d2c0d05718abdbc43cc539fde7219))
* **inquiry:** ask for the final answer when a response is cut ([83b7bb9](https://github.com/Disble/stylistic-hub/commit/83b7bb98a89729463d68608831fac788750f49fb))
* **inquiry:** keep an alternative that differs from the original on screen ([5aa60b0](https://github.com/Disble/stylistic-hub/commit/5aa60b0c9811693127535e91baf102fb117f8f41))
* **inquiry:** leave no citation without its source ([86b2a2b](https://github.com/Disble/stylistic-hub/commit/86b2a2be6b98b5573f238769f0f6a8d1a44849b2))
* **inquiry:** offer web consent on the first external reference request ([44ef554](https://github.com/Disble/stylistic-hub/commit/44ef554d0dfe45bffaa19da687f3d12273b4cd68))
* **inquiry:** recover from Exa quota with a keyless web source ([fd14e73](https://github.com/Disble/stylistic-hub/commit/fd14e7386a8ade49795ed8a585353fa1cd3205bb))
* **inquiry:** refuse redirects and answers given before reading the sources ([62d861e](https://github.com/Disble/stylistic-hub/commit/62d861eacfc7075086c68f8c8ca6fd66249300cf))
* **inquiry:** search sources conceived for writing in Spanish ([8b0923f](https://github.com/Disble/stylistic-hub/commit/8b0923fc6197149ee44c07e66b190c35d86c313f))
* **installer:** bundle dlexa v0.1.1 with its Apache 2.0 license ([d6cfda1](https://github.com/Disble/stylistic-hub/commit/d6cfda1da150c1dc1cf6327ff508e38b3c49339e))
* **observability:** carry over proposals stored in the decision table ([ca6353c](https://github.com/Disble/stylistic-hub/commit/ca6353cb85cf7d1029a9eab5b5e0db4acf95de4d))
* **observability:** expand existing decision proposal tables ([002b275](https://github.com/Disble/stylistic-hub/commit/002b2758037554fb015a3f14da4e42a749e3fce3))
* **observability:** keep decisions writable by beta.3 and searchable by the original text ([3f76d8e](https://github.com/Disble/stylistic-hub/commit/3f76d8ec4ea56784e430f081022a983d5cc037e9))
* **workflow:** place request cards inline and connect learning ([e127ac5](https://github.com/Disble/stylistic-hub/commit/e127ac59dda8a0ba643d3f8269e63b62c52f3fe9))

## [1.17.0-beta.5](https://github.com/Disble/stylistic-hub/compare/hub-v1.17.0-beta.4...hub-v1.17.0-beta.5) (2027-01-01)

### Features

* **mcp:** read the whole record of an experiment test ([25b0660](https://github.com/Disble/stylistic-hub/commit/25b06607494523d4649513f08f66f78d6effea11))

## [1.17.0-beta.4](https://github.com/Disble/stylistic-hub/compare/hub-v1.17.0-beta.3...hub-v1.17.0-beta.4) (2026-12-31)

### Features

* **feedback:** record the final wording the author decided on ([3dc3a6f](https://github.com/Disble/stylistic-hub/commit/3dc3a6f63f1fba71c897bbf6761132aaa13155fc))
* **feedback:** record when an editorial suggestion was consulted ([a084353](https://github.com/Disble/stylistic-hub/commit/a084353c21cd8c467e5c25fbe3393dce090f7e2e))
* **inquiry:** offer live answers and manual cancellation ([598615b](https://github.com/Disble/stylistic-hub/commit/598615bc97b8cf3f4fde12dc08b1a8d42c8a6986))

### Bug Fixes

* **observability:** carry over proposals stored in the decision table ([ca6353c](https://github.com/Disble/stylistic-hub/commit/ca6353cb85cf7d1029a9eab5b5e0db4acf95de4d))
* **observability:** expand existing decision proposal tables ([002b275](https://github.com/Disble/stylistic-hub/commit/002b2758037554fb015a3f14da4e42a749e3fce3))
* **observability:** keep decisions writable by beta.3 and searchable by the original text ([3f76d8e](https://github.com/Disble/stylistic-hub/commit/3f76d8ec4ea56784e430f081022a983d5cc037e9))

## [1.17.0-beta.3](https://github.com/Disble/stylistic-hub/compare/hub-v1.17.0-beta.2...hub-v1.17.0-beta.3) (2026-12-30)

### Features

* **inquiry:** offer structured alternatives to clients that ask for them ([6970cde](https://github.com/Disble/stylistic-hub/commit/6970cded9684e131b51b46c546de81c383a07364))

### Bug Fixes

* **inquiry:** keep an alternative that differs from the original on screen ([5aa60b0](https://github.com/Disble/stylistic-hub/commit/5aa60b0c9811693127535e91baf102fb117f8f41))
* **inquiry:** offer web consent on the first external reference request ([44ef554](https://github.com/Disble/stylistic-hub/commit/44ef554d0dfe45bffaa19da687f3d12273b4cd68))
* **inquiry:** recover from Exa quota with a keyless web source ([fd14e73](https://github.com/Disble/stylistic-hub/commit/fd14e7386a8ade49795ed8a585353fa1cd3205bb))
* **inquiry:** search sources conceived for writing in Spanish ([8b0923f](https://github.com/Disble/stylistic-hub/commit/8b0923fc6197149ee44c07e66b190c35d86c313f))

## [1.17.0-beta.2](https://github.com/Disble/stylistic-hub/compare/hub-v1.17.0-beta.1...hub-v1.17.0-beta.2) (2026-12-30)

### Features

* **api:** serve live inquiry steps and the models a question can use ([2b3eabf](https://github.com/Disble/stylistic-hub/commit/2b3eabfe3a37dcaa17a342b68075a44903cdbbe4))
* **inquiry:** time each step of a question and quote its sources ([270173b](https://github.com/Disble/stylistic-hub/commit/270173bcc6141cebeddc615c5d7fe2e02a006129))
* **llm:** report model rounds and tool calls, and let one call name its model ([4005fc3](https://github.com/Disble/stylistic-hub/commit/4005fc35f9bd98b989c04dfda92aa4881e52a9d2))

### Bug Fixes

* **api:** keep the published inquiry requests in the contract ([ecbdc37](https://github.com/Disble/stylistic-hub/commit/ecbdc370a628926750bdc0e53386fc8e642ab034))
* **inquiry:** answer availability in time and resume the right lookup ([04cf4b4](https://github.com/Disble/stylistic-hub/commit/04cf4b49220d2c0d05718abdbc43cc539fde7219))

## [1.17.0-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.16.0...hub-v1.17.0-beta.1) (2026-12-30)

### Features

* **api:** check scoped inquiry access without calling the model ([a76fa9c](https://github.com/Disble/stylistic-hub/commit/a76fa9ceb219d1e9e19a28b343881bd749992378))
* **api:** serve editorial inquiries behind their own module scope ([7abfe78](https://github.com/Disble/stylistic-hub/commit/7abfe78d3a77f939b50ce6093dec411ff7931a9f))
* **inquiry:** answer briefly and limit web searches per question ([5f465ae](https://github.com/Disble/stylistic-hub/commit/5f465aede5148aab5cb51f92fb193365af8f0360))
* **inquiry:** answer questions about a suggestion and keep the completed turns ([5500cd7](https://github.com/Disble/stylistic-hub/commit/5500cd7b4d69cd79c6feaf49052254b46e6a8e3d))
* **inquiry:** consult the RAE and answer with numbered sources ([1cb6eba](https://github.com/Disble/stylistic-hub/commit/1cb6ebac74a5dc7fb6e4edfb30900e779d1c4a6a))
* **inquiry:** let answers use bold and italic only ([f192919](https://github.com/Disble/stylistic-hub/commit/f192919bb20d4122802d38c11c0e5f84de504da6))
* **inquiry:** let the investigator call tools through the model port ([f693b9e](https://github.com/Disble/stylistic-hub/commit/f693b9e66c0308c3992e6b9301c80d0208ce8c6f))
* **inquiry:** search the web only for questions the author allows ([e878272](https://github.com/Disble/stylistic-hub/commit/e878272e9f41cdede45c1fdf10c9c8a8d8b7fd2c))
* **inquiry:** ship the dlexa executable with the hub ([95d4dee](https://github.com/Disble/stylistic-hub/commit/95d4deefa845626cdb2b21177fde2be8dc809ecb))
* **settings:** keep an optional Exa key for web searches ([848b143](https://github.com/Disble/stylistic-hub/commit/848b14339c0811d38bfb3b079a8a2717e5088b02))

### Bug Fixes

* **inquiry:** ask for the final answer when a response is cut ([83b7bb9](https://github.com/Disble/stylistic-hub/commit/83b7bb98a89729463d68608831fac788750f49fb))
* **inquiry:** leave no citation without its source ([86b2a2b](https://github.com/Disble/stylistic-hub/commit/86b2a2be6b98b5573f238769f0f6a8d1a44849b2))
* **inquiry:** refuse redirects and answers given before reading the sources ([62d861e](https://github.com/Disble/stylistic-hub/commit/62d861eacfc7075086c68f8c8ca6fd66249300cf))
* **installer:** bundle dlexa v0.1.1 with its Apache 2.0 license ([d6cfda1](https://github.com/Disble/stylistic-hub/commit/d6cfda1da150c1dc1cf6327ff508e38b3c49339e))

## [1.16.0](https://github.com/Disble/stylistic-hub/compare/hub-v1.15.1...hub-v1.16.0) (2026-12-27)

### Features

* **profiles:** abort a proposal by window and request ID ([f3e28f6](https://github.com/Disble/stylistic-hub/commit/f3e28f611ff4aee8677ed713647fef5767fcaf7a))
* **profiles:** carry earlier exchanges into Pi follow-ups ([acc0fa1](https://github.com/Disble/stylistic-hub/commit/acc0fa17911892fa90e22b664815510c6d85829f))
* **profiles:** confirm a new chat without discarding profile edits ([db4b0e9](https://github.com/Disble/stylistic-hub/commit/db4b0e9ddd7be867becc086b4b1c8164ba49ca44))
* **profiles:** keep one live chat per profile and recover canceled drafts ([670f294](https://github.com/Disble/stylistic-hub/commit/670f29408ced78eabb55169570148c64b427cc38))
* **voice:** load the model while recording and cut silence with Silero ([e89e167](https://github.com/Disble/stylistic-hub/commit/e89e167feb026201641b9a0fffc31389707a7420))
* **voice:** replace Sherpa with a serialized Parakeet Ultra worker ([613bfde](https://github.com/Disble/stylistic-hub/commit/613bfde987caa5d99f439a6dcc06543eae1791b5))
* **voice:** retire the previous speech model and read its size from the manifest ([10b3aec](https://github.com/Disble/stylistic-hub/commit/10b3aecf1856e477aebcc05350c2ad142fa2cadd))

### Bug Fixes

* close five races in saves, dictation, Word and the server ([7349f93](https://github.com/Disble/stylistic-hub/commit/7349f93b769461e2753c51a7edbe0968f3e0e9a7))
* **downloads:** handle cancellation during initial disk checks ([b1dd1dd](https://github.com/Disble/stylistic-hub/commit/b1dd1dd661d41be1d528e09f6bddf7842454ad4f))
* **profiles:** keep the Pi panel at its width with long messages ([f852e00](https://github.com/Disble/stylistic-hub/commit/f852e002bbc7a13952c72fed5e025a2ed4a448f2))
* **provider:** keep the fast mode switch as saved ([ddab280](https://github.com/Disble/stylistic-hub/commit/ddab2800ff15f9fb67f9e83724ff7f745402e53a))
* **renderer:** preserve newer profiles and group legacy Word in Home ([44938b8](https://github.com/Disble/stylistic-hub/commit/44938b8902453b27708159b8ec66845e04950018))
* **server:** disable restart when rollback was refused ([aa7c0f0](https://github.com/Disble/stylistic-hub/commit/aa7c0f054cf93e1703941fbf83e32514b5c326dd))
* **voice:** get the graphics card ready before the first dictation ([b201941](https://github.com/Disble/stylistic-hub/commit/b201941e0d41dee607b96b01777d288b208d63d7))
* **voice:** keep the idle timer of a replacement worker and guard retired model names ([c57b48a](https://github.com/Disble/stylistic-hub/commit/c57b48a5d557a326c46df724ddf6eb1212ca1979))
* **word:** limit noninteractive commands without expiring consent ([8233a3c](https://github.com/Disble/stylistic-hub/commit/8233a3c13cb3373ab029bddb5ae97b52a384a46b))

### Performance Improvements

* **installer:** leave out source maps and unused languages ([0e19c19](https://github.com/Disble/stylistic-hub/commit/0e19c19e3cc24efa490bb0e81f31ddde165765da))
* **installer:** pack a single download and release without an extra wait ([e8160d2](https://github.com/Disble/stylistic-hub/commit/e8160d22885842a1a0cead9358778e83a73decc5))

## [1.16.0-beta.3](https://github.com/Disble/stylistic-hub/compare/hub-v1.16.0-beta.2...hub-v1.16.0-beta.3) (2026-12-27)

### Features

* **profiles:** abort a proposal by window and request ID ([f3e28f6](https://github.com/Disble/stylistic-hub/commit/f3e28f611ff4aee8677ed713647fef5767fcaf7a))
* **profiles:** carry earlier exchanges into Pi follow-ups ([acc0fa1](https://github.com/Disble/stylistic-hub/commit/acc0fa17911892fa90e22b664815510c6d85829f))
* **profiles:** confirm a new chat without discarding profile edits ([db4b0e9](https://github.com/Disble/stylistic-hub/commit/db4b0e9ddd7be867becc086b4b1c8164ba49ca44))
* **profiles:** keep one live chat per profile and recover canceled drafts ([670f294](https://github.com/Disble/stylistic-hub/commit/670f29408ced78eabb55169570148c64b427cc38))

### Bug Fixes

* **profiles:** keep the Pi panel at its width with long messages ([f852e00](https://github.com/Disble/stylistic-hub/commit/f852e002bbc7a13952c72fed5e025a2ed4a448f2))

## [1.16.0-beta.2](https://github.com/Disble/stylistic-hub/compare/hub-v1.16.0-beta.1...hub-v1.16.0-beta.2) (2026-12-27)

### Performance Improvements

* **installer:** leave out source maps and unused languages ([0e19c19](https://github.com/Disble/stylistic-hub/commit/0e19c19e3cc24efa490bb0e81f31ddde165765da))
* **installer:** pack a single download and release without an extra wait ([e8160d2](https://github.com/Disble/stylistic-hub/commit/e8160d22885842a1a0cead9358778e83a73decc5))

## [1.16.0-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.15.2-beta.2...hub-v1.16.0-beta.1) (2026-12-27)

### Features

* **voice:** load the model while recording and cut silence with Silero ([e89e167](https://github.com/Disble/stylistic-hub/commit/e89e167feb026201641b9a0fffc31389707a7420))
* **voice:** replace Sherpa with a serialized Parakeet Ultra worker ([613bfde](https://github.com/Disble/stylistic-hub/commit/613bfde987caa5d99f439a6dcc06543eae1791b5))
* **voice:** retire the previous speech model and read its size from the manifest ([10b3aec](https://github.com/Disble/stylistic-hub/commit/10b3aecf1856e477aebcc05350c2ad142fa2cadd))

### Bug Fixes

* **voice:** get the graphics card ready before the first dictation ([b201941](https://github.com/Disble/stylistic-hub/commit/b201941e0d41dee607b96b01777d288b208d63d7))
* **voice:** keep the idle timer of a replacement worker and guard retired model names ([c57b48a](https://github.com/Disble/stylistic-hub/commit/c57b48a5d557a326c46df724ddf6eb1212ca1979))

## [1.15.2-beta.2](https://github.com/Disble/stylistic-hub/compare/hub-v1.15.2-beta.1...hub-v1.15.2-beta.2) (2026-12-27)

### Bug Fixes

* **downloads:** handle cancellation during initial disk checks ([b1dd1dd](https://github.com/Disble/stylistic-hub/commit/b1dd1dd661d41be1d528e09f6bddf7842454ad4f))
* **renderer:** preserve newer profiles and group legacy Word in Home ([44938b8](https://github.com/Disble/stylistic-hub/commit/44938b8902453b27708159b8ec66845e04950018))
* **server:** disable restart when rollback was refused ([aa7c0f0](https://github.com/Disble/stylistic-hub/commit/aa7c0f054cf93e1703941fbf83e32514b5c326dd))
* **word:** limit noninteractive commands without expiring consent ([8233a3c](https://github.com/Disble/stylistic-hub/commit/8233a3c13cb3373ab029bddb5ae97b52a384a46b))

## [1.15.2-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.15.1...hub-v1.15.2-beta.1) (2026-12-24)

### Bug Fixes

* close five races in saves, dictation, Word and the server ([7349f93](https://github.com/Disble/stylistic-hub/commit/7349f93b769461e2753c51a7edbe0968f3e0e9a7))
* **provider:** keep the fast mode switch as saved ([ddab280](https://github.com/Disble/stylistic-hub/commit/ddab2800ff15f9fb67f9e83724ff7f745402e53a))

## [1.15.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.15.0...hub-v1.15.1) (2026-12-24)

### Bug Fixes

* **home:** show every module installed on this computer ([900470d](https://github.com/Disble/stylistic-hub/commit/900470d59b71c0e84614d2a2378a9313ac3f9733))

## [1.15.0](https://github.com/Disble/stylistic-hub/compare/hub-v1.14.0...hub-v1.15.0) (2026-12-24)

### Features

* **api:** developer switches gate the agent's experiment tools ([5de7aff](https://github.com/Disble/stylistic-hub/commit/5de7aff4e52777a250cb5cea3fbbb9d5a40c0edb))
* **api:** open experiments from recorded suggestions ([1385391](https://github.com/Disble/stylistic-hub/commit/1385391c4e426ef88fbf27cad74a4686efbd5e90))
* **api:** the agent builds a card and reads the user's comment on it ([27eeb29](https://github.com/Disble/stylistic-hub/commit/27eeb298ad2a228bd29770e3b9183bb58a36e072))
* **api:** the agent places cards on an experiment's canvas ([eea4cc0](https://github.com/Disble/stylistic-hub/commit/eea4cc006e83363ab99ca2e2fa96e34c89592351))
* **api:** the hub closes an experiment and reads a test's record ([817ffd5](https://github.com/Disble/stylistic-hub/commit/817ffd5fe1c8360393079d7c5b02bfc18c823246))
* **api:** the hub starts a planned test, the agent only plans ([b35e9b7](https://github.com/Disble/stylistic-hub/commit/b35e9b7150904a2eb273cc76d3984632d4994a9a))
* **bridge:** a card's comment reaches the hub server ([f5a7a51](https://github.com/Disble/stylistic-hub/commit/f5a7a51f50e7c8de9e802ce36989938e2af75a8e))
* **bridge:** closing an experiment and a test's record reach the renderer ([87917c0](https://github.com/Disble/stylistic-hub/commit/87917c0f6c90b11a63530f6183f89f8c9a935d8d))
* **bridge:** developer switches and the agent status reach the renderer ([4d6ea15](https://github.com/Disble/stylistic-hub/commit/4d6ea15695aa794340a8cbb6b61185b48eac49de))
* **bridge:** experiments reach the renderer ([9ac2328](https://github.com/Disble/stylistic-hub/commit/9ac2328d15462ac76804175401cf17e97aa02c80))
* **bridge:** the canvas and the user's choice reach the renderer ([00ad884](https://github.com/Disble/stylistic-hub/commit/00ad88474946434e5d6aa8789593c43d7076f1d8))
* **datasets:** browse recorded analyses, their suggestions and one suggestion ([6b1e570](https://github.com/Disble/stylistic-hub/commit/6b1e570ed0830dc5bb20344d1e250ce6aabf466a))
* **experiments:** draw agent-built cards in a sandboxed frame ([56d5f64](https://github.com/Disble/stylistic-hub/commit/56d5f64074b7b40504ea46ed2fcd0ce041627e3a))
* **experiments:** finish an experiment and read its report and results ([0d9478a](https://github.com/Disble/stylistic-hub/commit/0d9478a4f67b6876ee46edadaf10e31e2b90d6a2))
* **experiments:** list experiments and follow one through its three steps ([b6a40c7](https://github.com/Disble/stylistic-hub/commit/b6a40c7f9a53c7a2337b9893ccb5183f8952fc80))
* **experiments:** persist experiment questions and test expectations ([4ea301b](https://github.com/Disble/stylistic-hub/commit/4ea301b55dc0d36a695e3d63487723803d304932))
* **experiments:** replay recorded model steps outside analysis parts ([949f273](https://github.com/Disble/stylistic-hub/commit/949f273d0a9c99f64df99b4f22a271c25d17d5d0))
* **experiments:** replay recorded parts, compare them and run tests over MCP ([c1fb64b](https://github.com/Disble/stylistic-hub/commit/c1fb64b94bbc910ba8abb62079091bb563f71a2e))
* **experiments:** show an experiment's canvas with its cards ([1ef8a5b](https://github.com/Disble/stylistic-hub/commit/1ef8a5b4d28260a19cb5ecc2b537471ff8a63d2a))
* **experiments:** show planned changes before test execution ([902fd17](https://github.com/Disble/stylistic-hub/commit/902fd17382c6ae91a32c9b2f1c46d965f025378b))
* **experiments:** show recorded-step tests and their outputs ([a69dee8](https://github.com/Disble/stylistic-hub/commit/a69dee84a214d6749325869ffb41ba6d95475688))
* **experiments:** show tests and cards in list and canvas tabs ([60f9e67](https://github.com/Disble/stylistic-hub/commit/60f9e677c695bc65a5e3a376877f23c6d4d21184))
* **experiments:** start from a dataset suggestion ([edf1abc](https://github.com/Disble/stylistic-hub/commit/edf1abce93ca9227a5566df617547605da184632))
* **experiments:** unify tests and show results before closing ([371f9d1](https://github.com/Disble/stylistic-hub/commit/371f9d1b1c89833057b4114d929d00aacb552ff9))
* **hub:** give each component its own screen and one shared card ([fbf5624](https://github.com/Disble/stylistic-hub/commit/fbf562418a7ccb016a19eb3c007209a385460ab5))
* **hub:** split the rail into the writer's screens and the setup ([ba637fd](https://github.com/Disble/stylistic-hub/commit/ba637fde0b80a356fb926a0379d486736f8023ee))
* **metrics:** open Explore from Metrics and narrow it to the latest run ([69500ef](https://github.com/Disble/stylistic-hub/commit/69500efb3bfce5715a0ff58bc839d4006a224360))
* **metrics:** read the detail of an analysis more easily ([1e44753](https://github.com/Disble/stylistic-hub/commit/1e447539fc4401c58a93e67456b35846440e7ecf))
* **metrics:** reuse the annotated analysis text viewer ([9139563](https://github.com/Disble/stylistic-hub/commit/9139563c79c28a0d9327781ff7c3857020a83ed9))
* **metrics:** show the author how their suggestions land ([885680a](https://github.com/Disble/stylistic-hub/commit/885680ad5b884153f507d60f939ff0b6c97a0a9a))
* **observability:** answer the author's figures per week, analysis and category ([91de7ac](https://github.com/Disble/stylistic-hub/commit/91de7acb428c5f14f3994f3bc011de7b77ec7582))
* **observability:** explore the record inside the Metrics screen ([286624c](https://github.com/Disble/stylistic-hub/commit/286624c4135b2364627a80dd70615dc68a80c582))
* **observability:** let the window read the record ([8c24b8d](https://github.com/Disble/stylistic-hub/commit/8c24b8d9c9cdb2d8600de5e6b165adfa713e5065))
* **observability:** load the suggestions and decisions the hub already had ([e387203](https://github.com/Disble/stylistic-hub/commit/e387203684aede6c1c20db151710521a3a5d6b50))
* **observability:** name a prompt version by its step and say when it changed ([f65d33a](https://github.com/Disble/stylistic-hub/commit/f65d33aa3bc3ebe687162967dd8726f7ef148fbb))
* **observability:** open one analysis, group and filter by category and severity ([4d203ae](https://github.com/Disble/stylistic-hub/commit/4d203ae537251ea74fe85c98c692e553d157986c))
* **observability:** read the record through the API ([43bcd50](https://github.com/Disble/stylistic-hub/commit/43bcd5047fe02b4d2dd4dbf708fdfa8806055946))
* **observability:** record every model request in a DuckDB file ([32315a7](https://github.com/Disble/stylistic-hub/commit/32315a73e72dafae1ad7317c7cabf6ba728fb795))
* **observability:** record suggestions with their case, and the author's decisions ([24f3e89](https://github.com/Disble/stylistic-hub/commit/24f3e893dedb3093a96345203c5523fe379c8c08))
* **observability:** record the local steps of a part and the context of each call ([b87cd46](https://github.com/Disble/stylistic-hub/commit/b87cd460101c63d94b405d08c4aa8ffd18bc589e))
* **observability:** serve the record to agents over MCP ([69c69a4](https://github.com/Disble/stylistic-hub/commit/69c69a4fdbeae39a53b4f56fae82156d15b24e05))
* **observability:** show the Metrics screen ([83ec9ca](https://github.com/Disble/stylistic-hub/commit/83ec9cac39a9cf20fece7a5e96965d8d46c02f8b))
* **settings:** add the Developer switches and the agent connection ([667e1cc](https://github.com/Disble/stylistic-hub/commit/667e1ccf061b19bb67363722fce7c4505961539f))

### Bug Fixes

* **experiments:** keep the agent wording on suggestions opened from an experiment ([fa86ea1](https://github.com/Disble/stylistic-hub/commit/fa86ea1bde1996296c619337a7d9194cb5345f17))
* **experiments:** mark open results as available with neutral outcome copy ([f5f5dc9](https://github.com/Disble/stylistic-hub/commit/f5f5dc99a4d280576c914623deaa4ab07ec62856))
* **experiments:** refuse a test whose change or watched point would be dropped ([0b3f6a7](https://github.com/Disble/stylistic-hub/commit/0b3f6a7d50dc821b5b3c0b0effc6121fa0333233))
* **experiments:** require a destination before opening an experiment ([e9c378b](https://github.com/Disble/stylistic-hub/commit/e9c378b7f8c9d1fda9f55e7515a77bdea49782ad))
* **experiments:** size the embedded canvas viewport ([94509bc](https://github.com/Disble/stylistic-hub/commit/94509bca04bf27f7d34f9a3292fdda1d2e1d2ce2))
* **hub:** keep Windows sign-in in the tray ([0187734](https://github.com/Disble/stylistic-hub/commit/01877346caac59a9a15381c8f1befaf790204c84))
* **hub:** persist Windows startup opt-out atomically ([693ae47](https://github.com/Disble/stylistic-hub/commit/693ae47db33988a60eefc39ecf742260e73c66ce))
* **library:** offer the Obsidian plugin only where Obsidian is ([33c5f82](https://github.com/Disble/stylistic-hub/commit/33c5f827f1815fccf2ba4b88b58b2d383bfd9a76))
* **main:** report the server running only once it answers ([944057e](https://github.com/Disble/stylistic-hub/commit/944057ef0767a3f3d0913b293083e9d136c98d1e))
* **mcp:** answer an analysis an agent can read, and its texts one at a time ([32d8b68](https://github.com/Disble/stylistic-hub/commit/32d8b68ebb774bb92a53d634e0d1c93e2e4bb1ca))
* **metrics:** count periods in local days and fit the step panel to the window ([c804421](https://github.com/Disble/stylistic-hub/commit/c804421405e27f79badabad230ce0e61b07c820a))
* **metrics:** keep a long list of suggestions inside its card ([cfe48bf](https://github.com/Disble/stylistic-hub/commit/cfe48bf2601c017ef07cd63fd17b284bd810e7fc))
* **metrics:** let Copy write to the clipboard in the hub window ([fab8500](https://github.com/Disble/stylistic-hub/commit/fab8500dbfeec83d121431808b826da8af56c953))
* **metrics:** let every chart follow its card's width ([008bab9](https://github.com/Disble/stylistic-hub/commit/008bab9edff1d1e6668b34aa30bd7697f29f1e24))
* **metrics:** put the step panel's scroll bar at the card's edge ([8961315](https://github.com/Disble/stylistic-hub/commit/8961315329fcee27a62f236fd3d437f55b953a26))
* **metrics:** render the Add filter popup and the chart tooltip in the theme ([31be7ec](https://github.com/Disble/stylistic-hub/commit/31be7ece63ef39dc52fc48f518711e46b61f6592))
* **metrics:** scroll every tab of the step panel inside its card ([d899c59](https://github.com/Disble/stylistic-hub/commit/d899c594c10c3bff1c197cf632cc1853aa36b65d))
* **metrics:** show the chart tooltip whole near the axis ([9366f42](https://github.com/Disble/stylistic-hub/commit/9366f42581bdd04fc554829c14f72c2fe1f6180c))
* **observability:** count a day of the series in the computer's time zone ([6b9d47d](https://github.com/Disble/stylistic-hub/commit/6b9d47df4d91d3587b5a5cb985d9fbb7be0e4ff0))
* **observability:** list long analyses and refuse numbers the record cannot hold ([20db99d](https://github.com/Disble/stylistic-hub/commit/20db99d7d672e6375b5d20fd4832c8e48bfe2dce))
* **observability:** load DuckDB with the first row, not with the backend ([d5b52d9](https://github.com/Disble/stylistic-hub/commit/d5b52d9b3704747a212f8c0f3f99a46a482b57e3))
* **ui-preview:** pass each step sample to spanOf by name ([d06a3fd](https://github.com/Disble/stylistic-hub/commit/d06a3fdcf77a837a27a41bef9ea8d9052978e924))

## [1.15.0-beta.3](https://github.com/Disble/stylistic-hub/compare/hub-v1.15.0-beta.2...hub-v1.15.0-beta.3) (2026-12-22)

### Bug Fixes

* **hub:** keep Windows sign-in in the tray ([0187734](https://github.com/Disble/stylistic-hub/commit/01877346caac59a9a15381c8f1befaf790204c84))
* **hub:** persist Windows startup opt-out atomically ([693ae47](https://github.com/Disble/stylistic-hub/commit/693ae47db33988a60eefc39ecf742260e73c66ce))

## [1.15.0-beta.2](https://github.com/Disble/stylistic-hub/compare/hub-v1.15.0-beta.1...hub-v1.15.0-beta.2) (2026-12-21)

### Features

* **api:** developer switches gate the agent's experiment tools ([5de7aff](https://github.com/Disble/stylistic-hub/commit/5de7aff4e52777a250cb5cea3fbbb9d5a40c0edb))
* **api:** open experiments from recorded suggestions ([1385391](https://github.com/Disble/stylistic-hub/commit/1385391c4e426ef88fbf27cad74a4686efbd5e90))
* **api:** the agent builds a card and reads the user's comment on it ([27eeb29](https://github.com/Disble/stylistic-hub/commit/27eeb298ad2a228bd29770e3b9183bb58a36e072))
* **api:** the agent places cards on an experiment's canvas ([eea4cc0](https://github.com/Disble/stylistic-hub/commit/eea4cc006e83363ab99ca2e2fa96e34c89592351))
* **api:** the hub closes an experiment and reads a test's record ([817ffd5](https://github.com/Disble/stylistic-hub/commit/817ffd5fe1c8360393079d7c5b02bfc18c823246))
* **api:** the hub starts a planned test, the agent only plans ([b35e9b7](https://github.com/Disble/stylistic-hub/commit/b35e9b7150904a2eb273cc76d3984632d4994a9a))
* **bridge:** a card's comment reaches the hub server ([f5a7a51](https://github.com/Disble/stylistic-hub/commit/f5a7a51f50e7c8de9e802ce36989938e2af75a8e))
* **bridge:** closing an experiment and a test's record reach the renderer ([87917c0](https://github.com/Disble/stylistic-hub/commit/87917c0f6c90b11a63530f6183f89f8c9a935d8d))
* **bridge:** developer switches and the agent status reach the renderer ([4d6ea15](https://github.com/Disble/stylistic-hub/commit/4d6ea15695aa794340a8cbb6b61185b48eac49de))
* **bridge:** experiments reach the renderer ([9ac2328](https://github.com/Disble/stylistic-hub/commit/9ac2328d15462ac76804175401cf17e97aa02c80))
* **bridge:** the canvas and the user's choice reach the renderer ([00ad884](https://github.com/Disble/stylistic-hub/commit/00ad88474946434e5d6aa8789593c43d7076f1d8))
* **datasets:** browse recorded analyses, their suggestions and one suggestion ([6b1e570](https://github.com/Disble/stylistic-hub/commit/6b1e570ed0830dc5bb20344d1e250ce6aabf466a))
* **experiments:** draw agent-built cards in a sandboxed frame ([56d5f64](https://github.com/Disble/stylistic-hub/commit/56d5f64074b7b40504ea46ed2fcd0ce041627e3a))
* **experiments:** finish an experiment and read its report and results ([0d9478a](https://github.com/Disble/stylistic-hub/commit/0d9478a4f67b6876ee46edadaf10e31e2b90d6a2))
* **experiments:** list experiments and follow one through its three steps ([b6a40c7](https://github.com/Disble/stylistic-hub/commit/b6a40c7f9a53c7a2337b9893ccb5183f8952fc80))
* **experiments:** persist experiment questions and test expectations ([4ea301b](https://github.com/Disble/stylistic-hub/commit/4ea301b55dc0d36a695e3d63487723803d304932))
* **experiments:** replay recorded model steps outside analysis parts ([949f273](https://github.com/Disble/stylistic-hub/commit/949f273d0a9c99f64df99b4f22a271c25d17d5d0))
* **experiments:** replay recorded parts, compare them and run tests over MCP ([c1fb64b](https://github.com/Disble/stylistic-hub/commit/c1fb64b94bbc910ba8abb62079091bb563f71a2e))
* **experiments:** show an experiment's canvas with its cards ([1ef8a5b](https://github.com/Disble/stylistic-hub/commit/1ef8a5b4d28260a19cb5ecc2b537471ff8a63d2a))
* **experiments:** show planned changes before test execution ([902fd17](https://github.com/Disble/stylistic-hub/commit/902fd17382c6ae91a32c9b2f1c46d965f025378b))
* **experiments:** show recorded-step tests and their outputs ([a69dee8](https://github.com/Disble/stylistic-hub/commit/a69dee84a214d6749325869ffb41ba6d95475688))
* **experiments:** show tests and cards in list and canvas tabs ([60f9e67](https://github.com/Disble/stylistic-hub/commit/60f9e677c695bc65a5e3a376877f23c6d4d21184))
* **experiments:** start from a dataset suggestion ([edf1abc](https://github.com/Disble/stylistic-hub/commit/edf1abce93ca9227a5566df617547605da184632))
* **experiments:** unify tests and show results before closing ([371f9d1](https://github.com/Disble/stylistic-hub/commit/371f9d1b1c89833057b4114d929d00aacb552ff9))
* **metrics:** reuse the annotated analysis text viewer ([9139563](https://github.com/Disble/stylistic-hub/commit/9139563c79c28a0d9327781ff7c3857020a83ed9))
* **settings:** add the Developer switches and the agent connection ([667e1cc](https://github.com/Disble/stylistic-hub/commit/667e1ccf061b19bb67363722fce7c4505961539f))

### Bug Fixes

* **experiments:** keep the agent wording on suggestions opened from an experiment ([fa86ea1](https://github.com/Disble/stylistic-hub/commit/fa86ea1bde1996296c619337a7d9194cb5345f17))
* **experiments:** mark open results as available with neutral outcome copy ([f5f5dc9](https://github.com/Disble/stylistic-hub/commit/f5f5dc99a4d280576c914623deaa4ab07ec62856))
* **experiments:** refuse a test whose change or watched point would be dropped ([0b3f6a7](https://github.com/Disble/stylistic-hub/commit/0b3f6a7d50dc821b5b3c0b0effc6121fa0333233))
* **experiments:** require a destination before opening an experiment ([e9c378b](https://github.com/Disble/stylistic-hub/commit/e9c378b7f8c9d1fda9f55e7515a77bdea49782ad))
* **experiments:** size the embedded canvas viewport ([94509bc](https://github.com/Disble/stylistic-hub/commit/94509bca04bf27f7d34f9a3292fdda1d2e1d2ce2))

## [1.15.0-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.14.0...hub-v1.15.0-beta.1) (2026-12-19)

### Features

* **hub:** give each component its own screen and one shared card ([fbf5624](https://github.com/Disble/stylistic-hub/commit/fbf562418a7ccb016a19eb3c007209a385460ab5))
* **hub:** split the rail into the writer's screens and the setup ([ba637fd](https://github.com/Disble/stylistic-hub/commit/ba637fde0b80a356fb926a0379d486736f8023ee))
* **metrics:** open Explore from Metrics and narrow it to the latest run ([69500ef](https://github.com/Disble/stylistic-hub/commit/69500efb3bfce5715a0ff58bc839d4006a224360))
* **metrics:** read the detail of an analysis more easily ([1e44753](https://github.com/Disble/stylistic-hub/commit/1e447539fc4401c58a93e67456b35846440e7ecf))
* **metrics:** show the author how their suggestions land ([885680a](https://github.com/Disble/stylistic-hub/commit/885680ad5b884153f507d60f939ff0b6c97a0a9a))
* **observability:** answer the author's figures per week, analysis and category ([91de7ac](https://github.com/Disble/stylistic-hub/commit/91de7acb428c5f14f3994f3bc011de7b77ec7582))
* **observability:** explore the record inside the Metrics screen ([286624c](https://github.com/Disble/stylistic-hub/commit/286624c4135b2364627a80dd70615dc68a80c582))
* **observability:** let the window read the record ([8c24b8d](https://github.com/Disble/stylistic-hub/commit/8c24b8d9c9cdb2d8600de5e6b165adfa713e5065))
* **observability:** load the suggestions and decisions the hub already had ([e387203](https://github.com/Disble/stylistic-hub/commit/e387203684aede6c1c20db151710521a3a5d6b50))
* **observability:** name a prompt version by its step and say when it changed ([f65d33a](https://github.com/Disble/stylistic-hub/commit/f65d33aa3bc3ebe687162967dd8726f7ef148fbb))
* **observability:** open one analysis, group and filter by category and severity ([4d203ae](https://github.com/Disble/stylistic-hub/commit/4d203ae537251ea74fe85c98c692e553d157986c))
* **observability:** read the record through the API ([43bcd50](https://github.com/Disble/stylistic-hub/commit/43bcd5047fe02b4d2dd4dbf708fdfa8806055946))
* **observability:** record every model request in a DuckDB file ([32315a7](https://github.com/Disble/stylistic-hub/commit/32315a73e72dafae1ad7317c7cabf6ba728fb795))
* **observability:** record suggestions with their case, and the author's decisions ([24f3e89](https://github.com/Disble/stylistic-hub/commit/24f3e893dedb3093a96345203c5523fe379c8c08))
* **observability:** record the local steps of a part and the context of each call ([b87cd46](https://github.com/Disble/stylistic-hub/commit/b87cd460101c63d94b405d08c4aa8ffd18bc589e))
* **observability:** serve the record to agents over MCP ([69c69a4](https://github.com/Disble/stylistic-hub/commit/69c69a4fdbeae39a53b4f56fae82156d15b24e05))
* **observability:** show the Metrics screen ([83ec9ca](https://github.com/Disble/stylistic-hub/commit/83ec9cac39a9cf20fece7a5e96965d8d46c02f8b))

### Bug Fixes

* **library:** offer the Obsidian plugin only where Obsidian is ([33c5f82](https://github.com/Disble/stylistic-hub/commit/33c5f827f1815fccf2ba4b88b58b2d383bfd9a76))
* **main:** report the server running only once it answers ([944057e](https://github.com/Disble/stylistic-hub/commit/944057ef0767a3f3d0913b293083e9d136c98d1e))
* **mcp:** answer an analysis an agent can read, and its texts one at a time ([32d8b68](https://github.com/Disble/stylistic-hub/commit/32d8b68ebb774bb92a53d634e0d1c93e2e4bb1ca))
* **metrics:** count periods in local days and fit the step panel to the window ([c804421](https://github.com/Disble/stylistic-hub/commit/c804421405e27f79badabad230ce0e61b07c820a))
* **metrics:** keep a long list of suggestions inside its card ([cfe48bf](https://github.com/Disble/stylistic-hub/commit/cfe48bf2601c017ef07cd63fd17b284bd810e7fc))
* **metrics:** let Copy write to the clipboard in the hub window ([fab8500](https://github.com/Disble/stylistic-hub/commit/fab8500dbfeec83d121431808b826da8af56c953))
* **metrics:** let every chart follow its card's width ([008bab9](https://github.com/Disble/stylistic-hub/commit/008bab9edff1d1e6668b34aa30bd7697f29f1e24))
* **metrics:** put the step panel's scroll bar at the card's edge ([8961315](https://github.com/Disble/stylistic-hub/commit/8961315329fcee27a62f236fd3d437f55b953a26))
* **metrics:** render the Add filter popup and the chart tooltip in the theme ([31be7ec](https://github.com/Disble/stylistic-hub/commit/31be7ece63ef39dc52fc48f518711e46b61f6592))
* **metrics:** scroll every tab of the step panel inside its card ([d899c59](https://github.com/Disble/stylistic-hub/commit/d899c594c10c3bff1c197cf632cc1853aa36b65d))
* **metrics:** show the chart tooltip whole near the axis ([9366f42](https://github.com/Disble/stylistic-hub/commit/9366f42581bdd04fc554829c14f72c2fe1f6180c))
* **observability:** count a day of the series in the computer's time zone ([6b9d47d](https://github.com/Disble/stylistic-hub/commit/6b9d47df4d91d3587b5a5cb985d9fbb7be0e4ff0))
* **observability:** list long analyses and refuse numbers the record cannot hold ([20db99d](https://github.com/Disble/stylistic-hub/commit/20db99d7d672e6375b5d20fd4832c8e48bfe2dce))
* **observability:** load DuckDB with the first row, not with the backend ([d5b52d9](https://github.com/Disble/stylistic-hub/commit/d5b52d9b3704747a212f8c0f3f99a46a482b57e3))
* **ui-preview:** pass each step sample to spanOf by name ([d06a3fd](https://github.com/Disble/stylistic-hub/commit/d06a3fdcf77a837a27a41bef9ea8d9052978e924))

## [1.14.0](https://github.com/Disble/stylistic-hub/compare/hub-v1.13.1...hub-v1.14.0) (2026-12-18)

### Features

* **analysis:** label suggestions by the case the corrector declares ([e5c37e6](https://github.com/Disble/stylistic-hub/commit/e5c37e66793c4080ebb215f79773298a8c984c86))
* **backend:** serve plugin modules over a local plain-HTTP access ([35f639d](https://github.com/Disble/stylistic-hub/commit/35f639d57ae01a87f5ee2f0fa907d2546942b91e))
* **library:** add an Obsidian plugin to the vaults Obsidian lists ([e839a6d](https://github.com/Disble/stylistic-hub/commit/e839a6d017dd3a12190b7063067028edd0766371))
* **modules:** install an Obsidian plugin module into a vault ([9ea9d2f](https://github.com/Disble/stylistic-hub/commit/9ea9d2fe495a9ce19fa525171d9056457a0767e1))
* **updates:** announce the local access among the APIs a server provides ([09a4975](https://github.com/Disble/stylistic-hub/commit/09a4975e7a8a420f3f293554dde85bef6cf6e8d9))

### Bug Fixes

* **backend:** serve the local access on 127.0.0.1 only, so its identity proof cannot be relayed ([141f612](https://github.com/Disble/stylistic-hub/commit/141f612bb79bc354d7060050f1897a1d67838c9d))
* **modules:** create nothing outside a vault when its plugins folder is a link ([6a91286](https://github.com/Disble/stylistic-hub/commit/6a91286931f86b31f8783329ac6739b9198cabf3))
* **modules:** keep Obsidian plugins in their vaults when the update state cannot be read ([c88ff05](https://github.com/Disble/stylistic-hub/commit/c88ff0524cf8eec9c62fd098b0efda0e046ecc9f))
* **modules:** refuse a plugin folder name that climbs out of plugins ([88c4894](https://github.com/Disble/stylistic-hub/commit/88c4894eb5f9426284ed49d2986865c1cbd9342e))
* **updates:** say a module needs a newer server instead of naming an API ([019a7ff](https://github.com/Disble/stylistic-hub/commit/019a7ff1087e5a95f53fcde5aaba93fc22855348))

## [1.14.0-beta.4](https://github.com/Disble/stylistic-hub/compare/hub-v1.14.0-beta.3...hub-v1.14.0-beta.4) (2026-12-18)

### Bug Fixes

* **modules:** refuse a plugin folder name that climbs out of plugins ([88c4894](https://github.com/Disble/stylistic-hub/commit/88c4894eb5f9426284ed49d2986865c1cbd9342e))

## [1.14.0-beta.3](https://github.com/Disble/stylistic-hub/compare/hub-v1.14.0-beta.2...hub-v1.14.0-beta.3) (2026-12-18)

### Bug Fixes

* **updates:** say a module needs a newer server instead of naming an API ([019a7ff](https://github.com/Disble/stylistic-hub/commit/019a7ff1087e5a95f53fcde5aaba93fc22855348))

## [1.14.0-beta.2](https://github.com/Disble/stylistic-hub/compare/hub-v1.14.0-beta.1...hub-v1.14.0-beta.2) (2026-12-18)

### Features

* **backend:** serve plugin modules over a local plain-HTTP access ([35f639d](https://github.com/Disble/stylistic-hub/commit/35f639d57ae01a87f5ee2f0fa907d2546942b91e))
* **library:** add an Obsidian plugin to the vaults Obsidian lists ([e839a6d](https://github.com/Disble/stylistic-hub/commit/e839a6d017dd3a12190b7063067028edd0766371))
* **modules:** install an Obsidian plugin module into a vault ([9ea9d2f](https://github.com/Disble/stylistic-hub/commit/9ea9d2fe495a9ce19fa525171d9056457a0767e1))
* **updates:** announce the local access among the APIs a server provides ([09a4975](https://github.com/Disble/stylistic-hub/commit/09a4975e7a8a420f3f293554dde85bef6cf6e8d9))

### Bug Fixes

* **backend:** serve the local access on 127.0.0.1 only, so its identity proof cannot be relayed ([141f612](https://github.com/Disble/stylistic-hub/commit/141f612bb79bc354d7060050f1897a1d67838c9d))
* **modules:** create nothing outside a vault when its plugins folder is a link ([6a91286](https://github.com/Disble/stylistic-hub/commit/6a91286931f86b31f8783329ac6739b9198cabf3))
* **modules:** keep Obsidian plugins in their vaults when the update state cannot be read ([c88ff05](https://github.com/Disble/stylistic-hub/commit/c88ff0524cf8eec9c62fd098b0efda0e046ecc9f))

## [1.14.0-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.13.1...hub-v1.14.0-beta.1) (2026-12-18)

### Features

* **analysis:** label suggestions by the case the corrector declares ([e5c37e6](https://github.com/Disble/stylistic-hub/commit/e5c37e66793c4080ebb215f79773298a8c984c86))

## [1.13.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.13.0...hub-v1.13.1) (2026-12-17)

### Bug Fixes

* **library:** show the hub's own updates in its history ([a63bdbe](https://github.com/Disble/stylistic-hub/commit/a63bdbe54868b703e0f01e42bc0deb3f28b81e5b))

## [1.13.1-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.13.0...hub-v1.13.1-beta.1) (2026-12-17)

### Bug Fixes

* **library:** show the hub's own updates in its history ([a63bdbe](https://github.com/Disble/stylistic-hub/commit/a63bdbe54868b703e0f01e42bc0deb3f28b81e5b))

## [1.13.0](https://github.com/Disble/stylistic-hub/compare/hub-v1.12.1...hub-v1.13.0) (2026-12-17)

### Features

* **hub:** choose the Word module by what each module declares ([50f6744](https://github.com/Disble/stylistic-hub/commit/50f6744401b1ef785c5469ec8a9fc398e8faab3d))
* **hub:** name a Word by year, show its build as a detail ([c6ebc64](https://github.com/Disble/stylistic-hub/commit/c6ebc646a9b2d4b0ac70b5f27881c4b1fb082247))
* **hub:** offer the add-in for old Word instead of refusing it ([7609099](https://github.com/Disble/stylistic-hub/commit/7609099a27442b6e80727cd1fda33e24bc49b408))
* **hub:** say which Word a module works with, from its declaration ([e9a97aa](https://github.com/Disble/stylistic-hub/commit/e9a97aa57b8a8c63c03c1403a8e33cb7e9c5227f))
* **hub:** show a waiting hub update in the menu, the tray and a notification ([441bc08](https://github.com/Disble/stylistic-hub/commit/441bc083e8d5538dfa8c3b30090ea8b1912e6736))
* **hub:** switch to the add-in that fits this Word, and disable the one that does not ([56a91e8](https://github.com/Disble/stylistic-hub/commit/56a91e89480c0c9b67aa2d0956a87ffd8a460abb))

### Bug Fixes

* **hub:** keep the sign-in notice of a workflow step inside its box ([9912fdb](https://github.com/Disble/stylistic-hub/commit/9912fdbcfee29f4313ce907d90315330458149bc))
* **hub:** read the Word build where Office 2016 leaves App Paths empty ([cdcd304](https://github.com/Disble/stylistic-hub/commit/cdcd304b2547903270804b7f513ed27e0b58bebb))

## [1.13.0-beta.2](https://github.com/Disble/stylistic-hub/compare/hub-v1.13.0-beta.1...hub-v1.13.0-beta.2) (2026-12-17)

### Features

* **hub:** name a Word by year, show its build as a detail ([c6ebc64](https://github.com/Disble/stylistic-hub/commit/c6ebc646a9b2d4b0ac70b5f27881c4b1fb082247))
* **hub:** show a waiting hub update in the menu, the tray and a notification ([441bc08](https://github.com/Disble/stylistic-hub/commit/441bc083e8d5538dfa8c3b30090ea8b1912e6736))
* **hub:** switch to the add-in that fits this Word, and disable the one that does not ([56a91e8](https://github.com/Disble/stylistic-hub/commit/56a91e89480c0c9b67aa2d0956a87ffd8a460abb))

## [1.13.0-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.12.2-beta.1...hub-v1.13.0-beta.1) (2026-12-16)

### Features

* **hub:** choose the Word module by what each module declares ([50f6744](https://github.com/Disble/stylistic-hub/commit/50f6744401b1ef785c5469ec8a9fc398e8faab3d))
* **hub:** offer the add-in for old Word instead of refusing it ([7609099](https://github.com/Disble/stylistic-hub/commit/7609099a27442b6e80727cd1fda33e24bc49b408))
* **hub:** say which Word a module works with, from its declaration ([e9a97aa](https://github.com/Disble/stylistic-hub/commit/e9a97aa57b8a8c63c03c1403a8e33cb7e9c5227f))

### Bug Fixes

* **hub:** read the Word build where Office 2016 leaves App Paths empty ([cdcd304](https://github.com/Disble/stylistic-hub/commit/cdcd304b2547903270804b7f513ed27e0b58bebb))

## [1.12.2-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.12.1...hub-v1.12.2-beta.1) (2026-12-16)

### Bug Fixes

* **hub:** keep the sign-in notice of a workflow step inside its box ([9912fdb](https://github.com/Disble/stylistic-hub/commit/9912fdbcfee29f4313ce907d90315330458149bc))

## [1.12.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.12.0...hub-v1.12.1) (2026-12-16)

### Bug Fixes

* **hub:** close the trigger document when the first close does not take ([3fb36db](https://github.com/Disble/stylistic-hub/commit/3fb36dba093366535a4439be2a051b9add4f5cd1))
* **hub:** recover from an update state file emptied by a power cut ([11128bd](https://github.com/Disble/stylistic-hub/commit/11128bd09049a378f3d720dc0e6cf1faa77a8399))
* **hub:** refuse to add the add-in to a Word older than version 2308 ([873083d](https://github.com/Disble/stylistic-hub/commit/873083d7faee69a88f1685855b5a72fb168f36f7))

## [1.12.0](https://github.com/Disble/stylistic-hub/compare/hub-v1.11.0...hub-v1.12.0) (2026-12-15)

### Features

* **hub:** fit the Workflow canvas to the window ([fc8fb45](https://github.com/Disble/stylistic-hub/commit/fc8fb45c6c56671d3cb3e03d0c48e56e6cfef06f))

## [1.11.0](https://github.com/Disble/stylistic-hub/compare/hub-v1.10.0...hub-v1.11.0) (2026-12-15)

### Features

* **hub:** say when everything in the Library is up to date ([f9dc2a7](https://github.com/Disble/stylistic-hub/commit/f9dc2a7ec091e2334fad65ae26969ac2133497d4))

## [1.10.0](https://github.com/Disble/stylistic-hub/compare/hub-v1.9.1...hub-v1.10.0) (2026-12-15)

### Features

* **hub:** show the state of API keys and the local model server ([96cb469](https://github.com/Disble/stylistic-hub/commit/96cb4696b40c1551e29cc75f9c1e9726ef86126d))

## [1.10.0-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.9.1-beta.1...hub-v1.10.0-beta.1) (2026-12-15)

### Features

* **hub:** show the state of API keys and the local model server ([96cb469](https://github.com/Disble/stylistic-hub/commit/96cb4696b40c1551e29cc75f9c1e9726ef86126d))

## [1.9.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.9.0...hub-v1.9.1) (2026-12-15)

### Bug Fixes

* **analysis:** stop treating a comma between juxtaposed clauses as an error ([5410950](https://github.com/Disble/stylistic-hub/commit/54109508d5dc1f00fb7c2f2769f01515444086d0))

## [1.9.1-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.9.0...hub-v1.9.1-beta.1) (2026-12-15)

### Bug Fixes

* **analysis:** stop treating a comma between juxtaposed clauses as an error ([5410950](https://github.com/Disble/stylistic-hub/commit/54109508d5dc1f00fb7c2f2769f01515444086d0))

## [1.9.0](https://github.com/Disble/stylistic-hub/compare/hub-v1.8.0...hub-v1.9.0) (2026-12-14)

### Features

* **analysis:** quote the DPD on the semicolon and the colon for every genre ([84c4631](https://github.com/Disble/stylistic-hub/commit/84c463141a7fc64d22b7ca176fe367d44d905ebb))
* **backend:** choose a model per pipeline step and expose the pipeline ([3de0aca](https://github.com/Disble/stylistic-hub/commit/3de0acaa04029ecde89427683af345c34b6d142f))
* **backend:** let the model merge, pass through or discard the static findings ([fae30a1](https://github.com/Disble/stylistic-hub/commit/fae30a14abe0618d354f42b0f3d040650448ec29))
* **backend:** record LanguageTool's checks and the echoes before each part ([473c77b](https://github.com/Disble/stylistic-hub/commit/473c77b3602521a55692b38988d37038f9a0e1e1))
* **backend:** store per-step pipeline settings ([7df4e1e](https://github.com/Disble/stylistic-hub/commit/7df4e1ee8baad10057f19f1e900fb95e3e28b239))
* **backend:** switch LanguageTool and the style habits by Quick checks group ([e4f6a38](https://github.com/Disble/stylistic-hub/commit/e4f6a38e0bb29e9cd9609a5f63b4354d8b3b6b9b))
* **hub:** add Quick checks with spelling and style habits switches (T7) ([322301d](https://github.com/Disble/stylistic-hub/commit/322301d22a83b662d0dd59642e06c26162445818))
* **hub:** center the server waiting state and draw it with the brand quill ([a7a8c40](https://github.com/Disble/stylistic-hub/commit/a7a8c4079a92e0f6f5f3d2825adc2a337ed0afa1))
* **hub:** download LanguageTool and its Java runtime on first launch ([1fb8743](https://github.com/Disble/stylistic-hub/commit/1fb87435e51135c5434342b292a2f4319c824a11))
* **hub:** match the Workflow screen to the approved mockup ([22edd9f](https://github.com/Disble/stylistic-hub/commit/22edd9f0b19f7ac035b36444858875517a051feb))
* **hub:** pick models from a searchable list grouped by provider ([7dd3d3f](https://github.com/Disble/stylistic-hub/commit/7dd3d3fbc2b911e5f040b0a0511ceab1878af1be))
* **hub:** reach the server's pipeline from the window ([1b5ad71](https://github.com/Disble/stylistic-hub/commit/1b5ad71e875a5983040bfc65d72d805c80e855da))
* **hub:** run LanguageTool on demand under the supervisor ([2a59170](https://github.com/Disble/stylistic-hub/commit/2a59170f93976211745520be59bbc7fffc39f185))
* **hub:** set one model for every AI step on AI provider ([bccc887](https://github.com/Disble/stylistic-hub/commit/bccc88763c7ede73d88936a1dd1eae6c7eb27827))
* **hub:** show a running analysis live on the Workflow canvas ([7444b36](https://github.com/Disble/stylistic-hub/commit/7444b368d2c55abc2bf63543ca3303512673b965))
* **hub:** show fast mode in its own box in the Workflow header ([6e78088](https://github.com/Disble/stylistic-hub/commit/6e7808849258125b546994cad8220669b5f51ce6))
* **hub:** show the analysis pipeline on a Workflow screen ([5ac2307](https://github.com/Disble/stylistic-hub/commit/5ac2307dc8702fc72006de14ee5b178de384f17a))
* **hub:** show the spelling and grammar engine download on Home and Local server ([cc3485d](https://github.com/Disble/stylistic-hub/commit/cc3485d36016069c0569e0db696f039bbca43a6e))
* **hub:** the working step breathes a glow, and the canvas drops its section count ([cf13cb0](https://github.com/Disble/stylistic-hub/commit/cf13cb0ae2988d7f7682d011408e6a2012f7bebd))
* **pipeline:** describe the analysis pipeline as a step catalog ([6078146](https://github.com/Disble/stylistic-hub/commit/6078146001894fbb049a7871482b1318280b1aac))
* **server:** list the running analyses for the hub ([fd91938](https://github.com/Disble/stylistic-hub/commit/fd919388f2f289dfb7f94801f0001e15dced0f53))
* **server:** report the Quick checks pass in an analysis's progress ([4a2c137](https://github.com/Disble/stylistic-hub/commit/4a2c13719df0705f117d9a16728e929c9991a58d))
* **stylistic-lint:** flag the worn-out phrases that proved precise on the novel ([44b4188](https://github.com/Disble/stylistic-hub/commit/44b41880b39ed35d6a16929071793569827f5e5a))
* **stylistic-lint:** wire the package into the hub as a Bun workspace ([622ea37](https://github.com/Disble/stylistic-hub/commit/622ea373806eb35d44dc630b701741085aedfee6))

### Bug Fixes

* **analysis:** allow a mid-statement narrator aside in lowercase (DPD raya 2.3e) ([057f135](https://github.com/Disble/stylistic-hub/commit/057f1354ab3e4d8736085f2161b58482493c27a4))
* **backend:** skip a step setting that is not JSON ([6426f86](https://github.com/Disble/stylistic-hub/commit/6426f86715b5ed258e19109c9e59f0b66057e897))
* clear the SonarCloud findings of the Workflow branch ([122eed0](https://github.com/Disble/stylistic-hub/commit/122eed02965d2cff14f5eaa2b413955d1ea8e246))
* **download:** close the partial file before reporting a failed download ([5340d49](https://github.com/Disble/stylistic-hub/commit/5340d499b5a4ed7ccd0a2d35d89d9cd7a497bffa))
* **hub:** ask to update an older server instead of listing the steps ([84cb336](https://github.com/Disble/stylistic-hub/commit/84cb3362d10d7c54d7cff4bdcb135f6878f4ac64))
* **hub:** draw the arrow to learning from the last step of the row ([6835c15](https://github.com/Disble/stylistic-hub/commit/6835c151f7190d7d3d72d2784003fe9a87e70cc2))
* **hub:** harden the LanguageTool download against stalls, locks and oversize bodies ([9f5d48f](https://github.com/Disble/stylistic-hub/commit/9f5d48f0037e553a7ce4ac7d1216e958174f0404))
* **hub:** keep a model id that contains the suggestions prefix ([bc7d533](https://github.com/Disble/stylistic-hub/commit/bc7d53342d28a0d1aad36e24d2baa0a0a4a33128))
* **hub:** keep popups from covering the whole window ([3ad20ee](https://github.com/Disble/stylistic-hub/commit/3ad20ee5e66b255614f7b60b3bd0c91001efcb88))
* **hub:** keep the step models when the confirmation is dismissed ([59e14d6](https://github.com/Disble/stylistic-hub/commit/59e14d69832d021f7f8411f6f91e0664af11f701))
* **hub:** let the model picker be erased and typed again ([ff1f6e6](https://github.com/Disble/stylistic-hub/commit/ff1f6e6ce89952c48541ecf8abc5e21dd9ebc5a0))
* **hub:** survive a java that cannot start, and make the host's stop final ([ea1197d](https://github.com/Disble/stylistic-hub/commit/ea1197d3159e446f8e99b4213ef0466a9deaff9a))
* **hub:** tidy the model breakdown, the confirm dialog and fast mode ([9878d1e](https://github.com/Disble/stylistic-hub/commit/9878d1ee1b1ada96f7e811a9f6d54b2b6a334065))
* **release:** keep the server install flat and workspace-aware ([5bc58ea](https://github.com/Disble/stylistic-hub/commit/5bc58eae69cb20239d78252e88adc77f26174402))
* **server:** declare the progress pass an extensible enum ([b0883b2](https://github.com/Disble/stylistic-hub/commit/b0883b2ac7e9f2c9a0e930af2b9c14c83581bb47))
* **stylistic-lint:** clear the SonarCloud reliability and security findings ([04f628f](https://github.com/Disble/stylistic-hub/commit/04f628fba41d39a4306aa6af0639cfb9b76ecb08))

## [1.9.0-beta.7](https://github.com/Disble/stylistic-hub/compare/hub-v1.9.0-beta.6...hub-v1.9.0-beta.7) (2026-12-14)

### Features

* **analysis:** quote the DPD on the semicolon and the colon for every genre ([84c4631](https://github.com/Disble/stylistic-hub/commit/84c463141a7fc64d22b7ca176fe367d44d905ebb))
* **hub:** show fast mode in its own box in the Workflow header ([6e78088](https://github.com/Disble/stylistic-hub/commit/6e7808849258125b546994cad8220669b5f51ce6))

## [1.9.0-beta.6](https://github.com/Disble/stylistic-hub/compare/hub-v1.9.0-beta.5...hub-v1.9.0-beta.6) (2026-12-14)

### Features

* **server:** report the Quick checks pass in an analysis's progress ([4a2c137](https://github.com/Disble/stylistic-hub/commit/4a2c13719df0705f117d9a16728e929c9991a58d))

### Bug Fixes

* **server:** declare the progress pass an extensible enum ([b0883b2](https://github.com/Disble/stylistic-hub/commit/b0883b2ac7e9f2c9a0e930af2b9c14c83581bb47))

## [1.9.0-beta.5](https://github.com/Disble/stylistic-hub/compare/hub-v1.9.0-beta.4...hub-v1.9.0-beta.5) (2026-12-14)

### Bug Fixes

* **analysis:** allow a mid-statement narrator aside in lowercase (DPD raya 2.3e) ([057f135](https://github.com/Disble/stylistic-hub/commit/057f1354ab3e4d8736085f2161b58482493c27a4))

## [1.9.0-beta.4](https://github.com/Disble/stylistic-hub/compare/hub-v1.9.0-beta.3...hub-v1.9.0-beta.4) (2026-12-14)

### Features

* **hub:** the working step breathes a glow, and the canvas drops its section count ([cf13cb0](https://github.com/Disble/stylistic-hub/commit/cf13cb0ae2988d7f7682d011408e6a2012f7bebd))

## [1.9.0-beta.3](https://github.com/Disble/stylistic-hub/compare/hub-v1.9.0-beta.2...hub-v1.9.0-beta.3) (2026-12-14)

### Features

* **hub:** show the spelling and grammar engine download on Home and Local server ([cc3485d](https://github.com/Disble/stylistic-hub/commit/cc3485d36016069c0569e0db696f039bbca43a6e))

## [1.9.0-beta.2](https://github.com/Disble/stylistic-hub/compare/hub-v1.9.0-beta.1...hub-v1.9.0-beta.2) (2026-12-14)

### Features

* **hub:** show a running analysis live on the Workflow canvas ([7444b36](https://github.com/Disble/stylistic-hub/commit/7444b368d2c55abc2bf63543ca3303512673b965))
* **server:** list the running analyses for the hub ([fd91938](https://github.com/Disble/stylistic-hub/commit/fd919388f2f289dfb7f94801f0001e15dced0f53))

## [1.9.0-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.8.0...hub-v1.9.0-beta.1) (2026-12-14)

### Features

* **backend:** choose a model per pipeline step and expose the pipeline ([3de0aca](https://github.com/Disble/stylistic-hub/commit/3de0acaa04029ecde89427683af345c34b6d142f))
* **backend:** let the model merge, pass through or discard the static findings ([fae30a1](https://github.com/Disble/stylistic-hub/commit/fae30a14abe0618d354f42b0f3d040650448ec29))
* **backend:** record LanguageTool's checks and the echoes before each part ([473c77b](https://github.com/Disble/stylistic-hub/commit/473c77b3602521a55692b38988d37038f9a0e1e1))
* **backend:** store per-step pipeline settings ([7df4e1e](https://github.com/Disble/stylistic-hub/commit/7df4e1ee8baad10057f19f1e900fb95e3e28b239))
* **backend:** switch LanguageTool and the style habits by Quick checks group ([e4f6a38](https://github.com/Disble/stylistic-hub/commit/e4f6a38e0bb29e9cd9609a5f63b4354d8b3b6b9b))
* **hub:** add Quick checks with spelling and style habits switches (T7) ([322301d](https://github.com/Disble/stylistic-hub/commit/322301d22a83b662d0dd59642e06c26162445818))
* **hub:** center the server waiting state and draw it with the brand quill ([a7a8c40](https://github.com/Disble/stylistic-hub/commit/a7a8c4079a92e0f6f5f3d2825adc2a337ed0afa1))
* **hub:** download LanguageTool and its Java runtime on first launch ([1fb8743](https://github.com/Disble/stylistic-hub/commit/1fb87435e51135c5434342b292a2f4319c824a11))
* **hub:** match the Workflow screen to the approved mockup ([22edd9f](https://github.com/Disble/stylistic-hub/commit/22edd9f0b19f7ac035b36444858875517a051feb))
* **hub:** pick models from a searchable list grouped by provider ([7dd3d3f](https://github.com/Disble/stylistic-hub/commit/7dd3d3fbc2b911e5f040b0a0511ceab1878af1be))
* **hub:** reach the server's pipeline from the window ([1b5ad71](https://github.com/Disble/stylistic-hub/commit/1b5ad71e875a5983040bfc65d72d805c80e855da))
* **hub:** run LanguageTool on demand under the supervisor ([2a59170](https://github.com/Disble/stylistic-hub/commit/2a59170f93976211745520be59bbc7fffc39f185))
* **hub:** set one model for every AI step on AI provider ([bccc887](https://github.com/Disble/stylistic-hub/commit/bccc88763c7ede73d88936a1dd1eae6c7eb27827))
* **hub:** show the analysis pipeline on a Workflow screen ([5ac2307](https://github.com/Disble/stylistic-hub/commit/5ac2307dc8702fc72006de14ee5b178de384f17a))
* **pipeline:** describe the analysis pipeline as a step catalog ([6078146](https://github.com/Disble/stylistic-hub/commit/6078146001894fbb049a7871482b1318280b1aac))
* **stylistic-lint:** flag the worn-out phrases that proved precise on the novel ([44b4188](https://github.com/Disble/stylistic-hub/commit/44b41880b39ed35d6a16929071793569827f5e5a))
* **stylistic-lint:** wire the package into the hub as a Bun workspace ([622ea37](https://github.com/Disble/stylistic-hub/commit/622ea373806eb35d44dc630b701741085aedfee6))

### Bug Fixes

* **backend:** skip a step setting that is not JSON ([6426f86](https://github.com/Disble/stylistic-hub/commit/6426f86715b5ed258e19109c9e59f0b66057e897))
* clear the SonarCloud findings of the Workflow branch ([122eed0](https://github.com/Disble/stylistic-hub/commit/122eed02965d2cff14f5eaa2b413955d1ea8e246))
* **hub:** ask to update an older server instead of listing the steps ([84cb336](https://github.com/Disble/stylistic-hub/commit/84cb3362d10d7c54d7cff4bdcb135f6878f4ac64))
* **hub:** draw the arrow to learning from the last step of the row ([6835c15](https://github.com/Disble/stylistic-hub/commit/6835c151f7190d7d3d72d2784003fe9a87e70cc2))
* **hub:** harden the LanguageTool download against stalls, locks and oversize bodies ([9f5d48f](https://github.com/Disble/stylistic-hub/commit/9f5d48f0037e553a7ce4ac7d1216e958174f0404))
* **hub:** keep a model id that contains the suggestions prefix ([bc7d533](https://github.com/Disble/stylistic-hub/commit/bc7d53342d28a0d1aad36e24d2baa0a0a4a33128))
* **hub:** keep popups from covering the whole window ([3ad20ee](https://github.com/Disble/stylistic-hub/commit/3ad20ee5e66b255614f7b60b3bd0c91001efcb88))
* **hub:** keep the step models when the confirmation is dismissed ([59e14d6](https://github.com/Disble/stylistic-hub/commit/59e14d69832d021f7f8411f6f91e0664af11f701))
* **hub:** let the model picker be erased and typed again ([ff1f6e6](https://github.com/Disble/stylistic-hub/commit/ff1f6e6ce89952c48541ecf8abc5e21dd9ebc5a0))
* **hub:** survive a java that cannot start, and make the host's stop final ([ea1197d](https://github.com/Disble/stylistic-hub/commit/ea1197d3159e446f8e99b4213ef0466a9deaff9a))
* **hub:** tidy the model breakdown, the confirm dialog and fast mode ([9878d1e](https://github.com/Disble/stylistic-hub/commit/9878d1ee1b1ada96f7e811a9f6d54b2b6a334065))
* **release:** keep the server install flat and workspace-aware ([5bc58ea](https://github.com/Disble/stylistic-hub/commit/5bc58eae69cb20239d78252e88adc77f26174402))
* **stylistic-lint:** clear the SonarCloud reliability and security findings ([04f628f](https://github.com/Disble/stylistic-hub/commit/04f628fba41d39a4306aa6af0639cfb9b76ecb08))

## [1.8.0](https://github.com/Disble/stylistic-hub/compare/hub-v1.7.0...hub-v1.8.0) (2026-12-13)

### Features

* **analysis:** report live progress and update the profile in the background ([1423633](https://github.com/Disble/stylistic-hub/commit/14236335173e8dfa202f0f19f9cc49b3e690e147))

### Bug Fixes

* **analysis:** keep no progress after an analysis ends and record only new sections ([76fa02d](https://github.com/Disble/stylistic-hub/commit/76fa02dd4bd2449a4c633641424c31096b40e083))

## [1.8.0-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.7.0...hub-v1.8.0-beta.1) (2026-12-13)

### Features

* **analysis:** report live progress and update the profile in the background ([1423633](https://github.com/Disble/stylistic-hub/commit/14236335173e8dfa202f0f19f9cc49b3e690e147))

### Bug Fixes

* **analysis:** keep no progress after an analysis ends and record only new sections ([76fa02d](https://github.com/Disble/stylistic-hub/commit/76fa02dd4bd2449a4c633641424c31096b40e083))

## [1.7.0](https://github.com/Disble/stylistic-hub/compare/hub-v1.6.0...hub-v1.7.0) (2026-12-13)

### Features

* **analysis:** carry the conventions a text keeps into the profile update ([d55e608](https://github.com/Disble/stylistic-hub/commit/d55e608a4fc9acb3ad952a889d0751d6f48331cf))
* **analysis:** restore the Bustos corrector and stop it inventing norms ([97a1888](https://github.com/Disble/stylistic-hub/commit/97a18883b4f42f791357f296d99f197aff8966b4))
* **hub:** adopt the new brand logo ([8fbf225](https://github.com/Disble/stylistic-hub/commit/8fbf225ac71e9537513deb5c2717226cf96df548))
* **hub:** find in the profile with Ctrl+F ([d9ec634](https://github.com/Disble/stylistic-hub/commit/d9ec634938340c5a9bfea2bee5f2124c32e22761))
* **hub:** let the user turn on fast mode on the provider screen ([bf6eaa5](https://github.com/Disble/stylistic-hub/commit/bf6eaa5feb591e1c5c55702b2010dd1f325a5a9d))
* **hub:** match the profiles screen to its mockup and talk to Pi about a selection ([35d7775](https://github.com/Disble/stylistic-hub/commit/35d7775bf50dfd2c68e21622c8eac1c0bb09299a))
* **hub:** show what Pi is doing, send it images and render its Markdown ([e302fb9](https://github.com/Disble/stylistic-hub/commit/e302fb979690c30f5182f0daf6dab6703a20e4da))
* **hub:** talk to Pi with the microphone, transcribed on this computer ([e6cb40d](https://github.com/Disble/stylistic-hub/commit/e6cb40dc577e88943b83d14045990ad2aad1a19a))
* **prompts:** keep a text consistent with the conventions its profile learns ([e9759c5](https://github.com/Disble/stylistic-hub/commit/e9759c51d271e52c7da3dd6bb3505deeb3aa348b))
* **server:** ask providers for their fast tier when the user turns it on ([92da9db](https://github.com/Disble/stylistic-hub/commit/92da9db35c318e732b1430b34a208f302b16e16b))

### Bug Fixes

* **analysis:** keep the corrector's examples within what the DPD states ([2cb4230](https://github.com/Disble/stylistic-hub/commit/2cb4230024d5bd99e29b86ba180ee7edaaa813a2))
* **hub:** drop proposal progress for a window that has closed ([57754c9](https://github.com/Disble/stylistic-hub/commit/57754c9aa05bae1591546ada18d196e2f0db3326))
* **hub:** keep the hub window on its own page ([8a60178](https://github.com/Disble/stylistic-hub/commit/8a60178170821396952738caaf8867a5db4957b6))
* **hub:** refresh the latest-value ref in the same commit as the screen ([9bfa1b1](https://github.com/Disble/stylistic-hub/commit/9bfa1b17da23b18000d2758be41735a4a838b8c2))
* **hub:** say when Pi no longer offers the chosen model ([d36df6c](https://github.com/Disble/stylistic-hub/commit/d36df6c562a9d19defabdce23079cd877ef1839f))
* **hub:** wait for the local server before reading the profiles ([16cee16](https://github.com/Disble/stylistic-hub/commit/16cee1608d0b04130c72ac5e13b711978ad93586))
* **profile:** let the author's feedback correct a hallucinated live pattern ([e47ff2e](https://github.com/Disble/stylistic-hub/commit/e47ff2eaeadf063b1c2d8d93ef2df5d00b156867))

## [1.7.0-beta.8](https://github.com/Disble/stylistic-hub/compare/hub-v1.7.0-beta.7...hub-v1.7.0-beta.8) (2026-12-13)

### Bug Fixes

* **hub:** say when Pi no longer offers the chosen model ([d36df6c](https://github.com/Disble/stylistic-hub/commit/d36df6c562a9d19defabdce23079cd877ef1839f))

## [1.7.0-beta.7](https://github.com/Disble/stylistic-hub/compare/hub-v1.7.0-beta.6...hub-v1.7.0-beta.7) (2026-12-12)

### Features

* **analysis:** carry the conventions a text keeps into the profile update ([d55e608](https://github.com/Disble/stylistic-hub/commit/d55e608a4fc9acb3ad952a889d0751d6f48331cf))
* **hub:** adopt the new brand logo ([8fbf225](https://github.com/Disble/stylistic-hub/commit/8fbf225ac71e9537513deb5c2717226cf96df548))
* **hub:** let the user turn on fast mode on the provider screen ([bf6eaa5](https://github.com/Disble/stylistic-hub/commit/bf6eaa5feb591e1c5c55702b2010dd1f325a5a9d))
* **prompts:** keep a text consistent with the conventions its profile learns ([e9759c5](https://github.com/Disble/stylistic-hub/commit/e9759c51d271e52c7da3dd6bb3505deeb3aa348b))
* **server:** ask providers for their fast tier when the user turns it on ([92da9db](https://github.com/Disble/stylistic-hub/commit/92da9db35c318e732b1430b34a208f302b16e16b))

## [1.7.0-beta.6](https://github.com/Disble/stylistic-hub/compare/hub-v1.7.0-beta.5...hub-v1.7.0-beta.6) (2026-12-12)

### Features

* **analysis:** restore the Bustos corrector and stop it inventing norms ([97a1888](https://github.com/Disble/stylistic-hub/commit/97a18883b4f42f791357f296d99f197aff8966b4))

### Bug Fixes

* **analysis:** keep the corrector's examples within what the DPD states ([2cb4230](https://github.com/Disble/stylistic-hub/commit/2cb4230024d5bd99e29b86ba180ee7edaaa813a2))
* **profile:** let the author's feedback correct a hallucinated live pattern ([e47ff2e](https://github.com/Disble/stylistic-hub/commit/e47ff2eaeadf063b1c2d8d93ef2df5d00b156867))

## [1.7.0-beta.5](https://github.com/Disble/stylistic-hub/compare/hub-v1.7.0-beta.4...hub-v1.7.0-beta.5) (2026-12-12)

### Features

* **hub:** show what Pi is doing, send it images and render its Markdown ([e302fb9](https://github.com/Disble/stylistic-hub/commit/e302fb979690c30f5182f0daf6dab6703a20e4da))

### Bug Fixes

* **hub:** drop proposal progress for a window that has closed ([57754c9](https://github.com/Disble/stylistic-hub/commit/57754c9aa05bae1591546ada18d196e2f0db3326))
* **hub:** keep the hub window on its own page ([8a60178](https://github.com/Disble/stylistic-hub/commit/8a60178170821396952738caaf8867a5db4957b6))
* **hub:** refresh the latest-value ref in the same commit as the screen ([9bfa1b1](https://github.com/Disble/stylistic-hub/commit/9bfa1b17da23b18000d2758be41735a4a838b8c2))

## [1.7.0-beta.4](https://github.com/Disble/stylistic-hub/compare/hub-v1.7.0-beta.3...hub-v1.7.0-beta.4) (2026-12-12)

### Features

* **hub:** find in the profile with Ctrl+F ([d9ec634](https://github.com/Disble/stylistic-hub/commit/d9ec634938340c5a9bfea2bee5f2124c32e22761))

## [1.7.0-beta.3](https://github.com/Disble/stylistic-hub/compare/hub-v1.7.0-beta.2...hub-v1.7.0-beta.3) (2026-12-12)

### Bug Fixes

* **hub:** wait for the local server before reading the profiles ([16cee16](https://github.com/Disble/stylistic-hub/commit/16cee1608d0b04130c72ac5e13b711978ad93586))

## [1.7.0-beta.2](https://github.com/Disble/stylistic-hub/compare/hub-v1.7.0-beta.1...hub-v1.7.0-beta.2) (2026-12-12)

### Features

* **hub:** talk to Pi with the microphone, transcribed on this computer ([e6cb40d](https://github.com/Disble/stylistic-hub/commit/e6cb40dc577e88943b83d14045990ad2aad1a19a))

## [1.7.0-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.6.0...hub-v1.7.0-beta.1) (2026-12-12)

### Features

* **hub:** match the profiles screen to its mockup and talk to Pi about a selection ([35d7775](https://github.com/Disble/stylistic-hub/commit/35d7775bf50dfd2c68e21622c8eac1c0bb09299a))

## [1.6.0](https://github.com/Disble/stylistic-hub/compare/hub-v1.5.1...hub-v1.6.0) (2026-12-12)

### Features

* **api:** list, edit, rename and propose document profiles ([81cdc1d](https://github.com/Disble/stylistic-hub/commit/81cdc1dc46a6e61d43d417bb252889f5ed777b1f))
* **hub:** reach the profile routes from the renderer ([932691f](https://github.com/Disble/stylistic-hub/commit/932691f9a19564e89e6299d8c2a92015285e2e42))
* **hub:** view and edit each document's style profile ([7d32043](https://github.com/Disble/stylistic-hub/commit/7d3204374b2861c901b9987dba32869be795c15b))

### Bug Fixes

* **release:** restore the build-server import lost in the role-file split ([70e3a1b](https://github.com/Disble/stylistic-hub/commit/70e3a1b73aea74d02ef4e35a05acc06615526629))

## [1.6.0-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.5.1...hub-v1.6.0-beta.1) (2026-12-12)

### Features

* **api:** list, edit, rename and propose document profiles ([81cdc1d](https://github.com/Disble/stylistic-hub/commit/81cdc1dc46a6e61d43d417bb252889f5ed777b1f))
* **hub:** reach the profile routes from the renderer ([932691f](https://github.com/Disble/stylistic-hub/commit/932691f9a19564e89e6299d8c2a92015285e2e42))
* **hub:** view and edit each document's style profile ([7d32043](https://github.com/Disble/stylistic-hub/commit/7d3204374b2861c901b9987dba32869be795c15b))

### Bug Fixes

* **release:** restore the build-server import lost in the role-file split ([70e3a1b](https://github.com/Disble/stylistic-hub/commit/70e3a1b73aea74d02ef4e35a05acc06615526629))

## [1.5.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.5.0...hub-v1.5.1) (2026-12-11)

### Bug Fixes

* **analysis:** keep only suggestions the add-in can place ([ddb87ad](https://github.com/Disble/stylistic-hub/commit/ddb87ad098bf4400557bfe0bbae204a09acaf069))
* **word:** keep the pane the user opens on the first click ([413bf4f](https://github.com/Disble/stylistic-hub/commit/413bf4f6e52ef13da03c8db11e7494804f42a1f8))

## [1.5.1-beta.2](https://github.com/Disble/stylistic-hub/compare/hub-v1.5.1-beta.1...hub-v1.5.1-beta.2) (2026-12-11)

### Bug Fixes

* **analysis:** keep only suggestions the add-in can place ([ddb87ad](https://github.com/Disble/stylistic-hub/commit/ddb87ad098bf4400557bfe0bbae204a09acaf069))

## [1.5.1-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.5.0...hub-v1.5.1-beta.1) (2026-12-10)

### Bug Fixes

* **word:** keep the pane the user opens on the first click ([413bf4f](https://github.com/Disble/stylistic-hub/commit/413bf4f6e52ef13da03c8db11e7494804f42a1f8))

## [1.5.0](https://github.com/Disble/stylistic-hub/compare/hub-v1.4.0...hub-v1.5.0) (2026-12-01)

### Features

* **api:** log task-pane locate failures behind an opt-in switch ([abbf8e1](https://github.com/Disble/stylistic-hub/commit/abbf8e15e49dfb7d642779d92b7f2947baae1b97))
* **api:** widen the task-pane failure log to apply failures ([479842a](https://github.com/Disble/stylistic-hub/commit/479842a76edc53162c97f4dfe8d7c89b0cd6e6a4))
* **hub:** log every apply failure the add-in sends, without a hub switch ([92f93d9](https://github.com/Disble/stylistic-hub/commit/92f93d9d8f66bb9d1b5c5fc3d03464da40a21e3d))

## [1.5.0-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.4.0...hub-v1.5.0-beta.1) (2026-11-30)

### Features

* **api:** log task-pane locate failures behind an opt-in switch ([abbf8e1](https://github.com/Disble/stylistic-hub/commit/abbf8e15e49dfb7d642779d92b7f2947baae1b97))
* **api:** widen the task-pane failure log to apply failures ([479842a](https://github.com/Disble/stylistic-hub/commit/479842a76edc53162c97f4dfe8d7c89b0cd6e6a4))
* **hub:** log every apply failure the add-in sends, without a hub switch ([92f93d9](https://github.com/Disble/stylistic-hub/commit/92f93d9d8f66bb9d1b5c5fc3d03464da40a21e3d))

## [1.4.0](https://github.com/Disble/stylistic-hub/compare/hub-v1.3.2...hub-v1.4.0) (2026-11-26)

### Features

* **library:** show what each channel would install ([b034c3f](https://github.com/Disble/stylistic-hub/commit/b034c3f9c0a599594a18d3bbb61bc570a3a18840))
* **provider:** show expired subscription sign-ins ([cb17ef0](https://github.com/Disble/stylistic-hub/commit/cb17ef01517897050fa8190c6637543f3cc2c7e9))

### Bug Fixes

* **library:** match the hub's own update rule and describe every reason ([9a72b7a](https://github.com/Disble/stylistic-hub/commit/9a72b7aa9dc6494c951144850ff5d62ab0f92313))
* **library:** show the version a channel would really leave installed ([f170d25](https://github.com/Disble/stylistic-hub/commit/f170d256a98c67dd87d67373a710d8f8ef73d34f))

## [1.4.0-beta.2](https://github.com/Disble/stylistic-hub/compare/hub-v1.4.0-beta.1...hub-v1.4.0-beta.2) (2026-11-26)

### Features

* **library:** show what each channel would install ([b034c3f](https://github.com/Disble/stylistic-hub/commit/b034c3f9c0a599594a18d3bbb61bc570a3a18840))

### Bug Fixes

* **library:** match the hub's own update rule and describe every reason ([9a72b7a](https://github.com/Disble/stylistic-hub/commit/9a72b7aa9dc6494c951144850ff5d62ab0f92313))
* **library:** show the version a channel would really leave installed ([f170d25](https://github.com/Disble/stylistic-hub/commit/f170d256a98c67dd87d67373a710d8f8ef73d34f))

## [1.4.0-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.3.2...hub-v1.4.0-beta.1) (2026-11-26)

### Features

* **provider:** show expired subscription sign-ins ([cb17ef0](https://github.com/Disble/stylistic-hub/commit/cb17ef01517897050fa8190c6637543f3cc2c7e9))

## [1.3.2](https://github.com/Disble/stylistic-hub/compare/hub-v1.3.1...hub-v1.3.2) (2026-11-24)

### Bug Fixes

* **main:** keep a refresh from launching over a rollback in progress ([a8301e7](https://github.com/Disble/stylistic-hub/commit/a8301e7a4109a46d6e5c97ac1c59f04f3c3c76ae))
* **main:** never leave a server restart held by a replaced launch ([ac5f6f4](https://github.com/Disble/stylistic-hub/commit/ac5f6f49dc6b17133c3f70193a60e0cd3ea0135c))
* **main:** stop marking a resumed server bad for a missed health check ([b1c44fa](https://github.com/Disble/stylistic-hub/commit/b1c44fa5a1ceaee6892980601cbce4c6d674b949))
* **renderer:** let screens use the whole window width ([769d568](https://github.com/Disble/stylistic-hub/commit/769d5688132960a645eb0f55ef977a37946c67cb))

## [1.3.2-beta.2](https://github.com/Disble/stylistic-hub/compare/hub-v1.3.2-beta.1...hub-v1.3.2-beta.2) (2026-11-24)

### Bug Fixes

* **main:** keep a refresh from launching over a rollback in progress ([a8301e7](https://github.com/Disble/stylistic-hub/commit/a8301e7a4109a46d6e5c97ac1c59f04f3c3c76ae))
* **main:** never leave a server restart held by a replaced launch ([ac5f6f4](https://github.com/Disble/stylistic-hub/commit/ac5f6f49dc6b17133c3f70193a60e0cd3ea0135c))
* **main:** stop marking a resumed server bad for a missed health check ([b1c44fa](https://github.com/Disble/stylistic-hub/commit/b1c44fa5a1ceaee6892980601cbce4c6d674b949))

## [1.3.2-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.3.1...hub-v1.3.2-beta.1) (2026-11-24)

### Bug Fixes

* **renderer:** let screens use the whole window width ([769d568](https://github.com/Disble/stylistic-hub/commit/769d5688132960a645eb0f55ef977a37946c67cb))

## [1.3.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.3.0...hub-v1.3.1) (2026-11-24)

### Bug Fixes

* **word:** keep the trigger Word had when the next one cannot be written ([754e954](https://github.com/Disble/stylistic-hub/commit/754e954f3be44e43d9c00ed6251f436da8f43a9c))
* **word:** refer the trigger to the registered module version ([9b5b3ba](https://github.com/Disble/stylistic-hub/commit/9b5b3ba7f1d13a46562b88b7fe4f8de9c0e84c2d))

## [1.3.1-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.3.0...hub-v1.3.1-beta.1) (2026-11-24)

### Bug Fixes

* **word:** keep the trigger Word had when the next one cannot be written ([754e954](https://github.com/Disble/stylistic-hub/commit/754e954f3be44e43d9c00ed6251f436da8f43a9c))
* **word:** refer the trigger to the registered module version ([9b5b3ba](https://github.com/Disble/stylistic-hub/commit/9b5b3ba7f1d13a46562b88b7fe4f8de9c0e84c2d))

## [1.3.0](https://github.com/Disble/stylistic-hub/compare/hub-v1.2.0...hub-v1.3.0) (2026-11-24)

### Features

* **server:** move the hub to port 41730 ([7487d4a](https://github.com/Disble/stylistic-hub/commit/7487d4a9a2450ec2532dc0b929675d43a8e80388))

### Bug Fixes

* **word:** pass the hub port to the Word session loader ([da01713](https://github.com/Disble/stylistic-hub/commit/da01713127b318b56b4e6a6b1f8252b6afcf057c))

## [1.3.0-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.2.0...hub-v1.3.0-beta.1) (2026-11-24)

### Features

* **server:** move the hub to port 41730 ([7487d4a](https://github.com/Disble/stylistic-hub/commit/7487d4a9a2450ec2532dc0b929675d43a8e80388))

### Bug Fixes

* **word:** pass the hub port to the Word session loader ([da01713](https://github.com/Disble/stylistic-hub/commit/da01713127b318b56b4e6a6b1f8252b6afcf057c))

## [1.2.0](https://github.com/Disble/stylistic-hub/compare/hub-v1.1.0...hub-v1.2.0) (2026-10-29)

### Features

* **library:** restart the hub into a downloaded update ([7c85a0f](https://github.com/Disble/stylistic-hub/commit/7c85a0fd5c2bf5a63df433c97cfa4e9b25be6b4b))
* **library:** show each step of the hub update ([7cd5f31](https://github.com/Disble/stylistic-hub/commit/7cd5f319325ed6934d3f3124d4483867598510ed))
* **updates:** let the beta channel take the newest of beta and stable ([83153b3](https://github.com/Disble/stylistic-hub/commit/83153b37e6efe7c48135102d7cd4dcd629e8afc2))

### Bug Fixes

* **addin:** reload a task pane Word opened without its host bridge ([ae6a895](https://github.com/Disble/stylistic-hub/commit/ae6a8958753f82712792ce4be973a4bbe83c1d73))
* **catalog:** never fall back to an older version on beta, nor merge stable ([c951db1](https://github.com/Disble/stylistic-hub/commit/c951db1997ead21175a478af428cfee5d0a32158))
* **word:** restore automatic loader after module readiness ([094ee92](https://github.com/Disble/stylistic-hub/commit/094ee92b65c8e96672a6e65cff57857579cc9da1))

## [1.2.0-beta.3](https://github.com/Disble/stylistic-hub/compare/hub-v1.2.0-beta.2...hub-v1.2.0-beta.3) (2026-10-22)

### Features

* **library:** show each step of the hub update ([7cd5f31](https://github.com/Disble/stylistic-hub/commit/7cd5f319325ed6934d3f3124d4483867598510ed))

## [1.2.0-beta.2](https://github.com/Disble/stylistic-hub/compare/hub-v1.2.0-beta.1...hub-v1.2.0-beta.2) (2026-10-22)

### Features

* **library:** restart the hub into a downloaded update ([7c85a0f](https://github.com/Disble/stylistic-hub/commit/7c85a0fd5c2bf5a63df433c97cfa4e9b25be6b4b))

## [1.2.0-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.1.1-beta.2...hub-v1.2.0-beta.1) (2026-10-22)

### Features

* **updates:** let the beta channel take the newest of beta and stable ([83153b3](https://github.com/Disble/stylistic-hub/commit/83153b37e6efe7c48135102d7cd4dcd629e8afc2))

### Bug Fixes

* **catalog:** never fall back to an older version on beta, nor merge stable ([c951db1](https://github.com/Disble/stylistic-hub/commit/c951db1997ead21175a478af428cfee5d0a32158))

## [1.1.1-beta.2](https://github.com/Disble/stylistic-hub/compare/hub-v1.1.1-beta.1...hub-v1.1.1-beta.2) (2026-10-21)

### Bug Fixes

* **addin:** reload a task pane Word opened without its host bridge ([ae6a895](https://github.com/Disble/stylistic-hub/commit/ae6a8958753f82712792ce4be973a4bbe83c1d73))

## [1.1.1-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.1.0...hub-v1.1.1-beta.1) (2026-10-20)

### Bug Fixes

* **word:** restore automatic loader after module readiness ([094ee92](https://github.com/Disble/stylistic-hub/commit/094ee92b65c8e96672a6e65cff57857579cc9da1))

## [1.1.0](https://github.com/Disble/stylistic-hub/compare/hub-v1.0.0...hub-v1.1.0) (2026-10-18)

### Features

* **word:** install the catalog add-in from Home and Word ([cffe66b](https://github.com/Disble/stylistic-hub/commit/cffe66bd2c634d2b129ac7006872af0eaef3500c))
* **word:** load only catalog add-ins in packaged hubs ([0a0cd1c](https://github.com/Disble/stylistic-hub/commit/0a0cd1c9e938db245712e3ddf8c3daea391d5218))

### Bug Fixes

* **health:** trust the managed leaf for server health checks ([fb2be58](https://github.com/Disble/stylistic-hub/commit/fb2be5845fc4d116e6069ba5fcdcf7b67aae6878))
* **scripts:** stage the Word directory without a CLI path ([2ec7b7a](https://github.com/Disble/stylistic-hub/commit/2ec7b7abcfcad9b35e20a3fb403153980b1cd8d8))

## [1.1.0-beta.1](https://github.com/Disble/stylistic-hub/compare/hub-v1.0.0...hub-v1.1.0-beta.1) (2026-10-18)

### Features

* **word:** install the catalog add-in from Home and Word ([cffe66b](https://github.com/Disble/stylistic-hub/commit/cffe66bd2c634d2b129ac7006872af0eaef3500c))
* **word:** load only catalog add-ins in packaged hubs ([0a0cd1c](https://github.com/Disble/stylistic-hub/commit/0a0cd1c9e938db245712e3ddf8c3daea391d5218))

### Bug Fixes

* **health:** trust the managed leaf for server health checks ([fb2be58](https://github.com/Disble/stylistic-hub/commit/fb2be5845fc4d116e6069ba5fcdcf7b67aae6878))
* **scripts:** stage the Word directory without a CLI path ([2ec7b7a](https://github.com/Disble/stylistic-hub/commit/2ec7b7abcfcad9b35e20a3fb403153980b1cd8d8))

## [1.0.0](https://github.com/Disble/stylistic-hub/compare/hub-v0.0.1...hub-v1.0.0) (2026-10-18)

### ⚠ BREAKING CHANGES

* **api:** between the v1 documents before and after.

### Features

* **catalog:** sign the catalog daily and maintain the key list ([eb6c280](https://github.com/Disble/stylistic-hub/commit/eb6c2804a2e8870c33dec97e77d0b9f4d94eebc3))
* **keys:** add the one-time signing key ceremony ([cb776e2](https://github.com/Disble/stylistic-hub/commit/cb776e2c8e62ff58421201195ee3a5e496c771c8))
* **keys:** publish the signed key list from the first ceremony ([85ec811](https://github.com/Disble/stylistic-hub/commit/85ec81183c61c8b484818108a7bb46bc9d3c3a52))
* **library:** list components with versions, channels and history ([1c1e1b5](https://github.com/Disble/stylistic-hub/commit/1c1e1b5d108f48174a42a7d635838c78bff1ce12))
* **library:** show the library screen with install and uninstall ([ce72df3](https://github.com/Disble/stylistic-hub/commit/ce72df32c9e57bddfebde42a55e154cd0d58bc5c))
* **modules:** add --module for development ([0aff592](https://github.com/Disble/stylistic-hub/commit/0aff592e7863fc72ad1fbbc223d1295b5bf51c8c))
* **modules:** switch module versions with a health check ([f162e65](https://github.com/Disble/stylistic-hub/commit/f162e656fb7f86f52cea5fd0407ed4e12d78d459))
* **provider:** say what leaves the machine ([dca49b1](https://github.com/Disble/stylistic-hub/commit/dca49b13683a3f2d0a665220a1a18c54f0955843))
* **release:** pack and sign the server as a component artifact ([a462017](https://github.com/Disble/stylistic-hub/commit/a462017a35ac61316e8c956fd225f0b826d8c167))
* **server:** choose the server and hub channels on the Server screen ([19b110b](https://github.com/Disble/stylistic-hub/commit/19b110b91c1b495c23dd2e00535ed1295d8b2a18))
* **server:** export a diagnostics bundle ([b5d2a8a](https://github.com/Disble/stylistic-hub/commit/b5d2a8a5c0cbf1814fdb9db6ddb336c1cee3ead8))
* **server:** record the minimum reader schema and back up before migrating ([53969f4](https://github.com/Disble/stylistic-hub/commit/53969f43c5a1825f05404acf5309ddee3d415c7d))
* **server:** run the server component with a health check and rollback ([d89fc76](https://github.com/Disble/stylistic-hub/commit/d89fc765cc39f7e36c72a18ca4c5864fbe5e647c))
* **server:** scope module tokens to their declared API groups ([201f96e](https://github.com/Disble/stylistic-hub/commit/201f96ef856e6ad5a7ed720b750235dcfcad4f90))
* **server:** serve each module under /m/<id>/ and list them ([7632476](https://github.com/Disble/stylistic-hub/commit/76324766f76d9b8917175aba5233d1b9c5d4055e))
* **server:** show a rolled-back server and why ([7503191](https://github.com/Disble/stylistic-hub/commit/750319172ea48556b9a52f30cba2eaa0590dd1fa))
* **signing:** add the verification library for signed releases ([d58c8b4](https://github.com/Disble/stylistic-hub/commit/d58c8b4c45957487293df92d9a2ed0c32dbd6f22))
* **supervisor:** hand a crash loop over and halt until the next start ([fc96051](https://github.com/Disble/stylistic-hub/commit/fc96051e8042bed4837c56506184f6b65155ca20))
* **updates:** extract component zips strictly with yauzl ([95731dc](https://github.com/Disble/stylistic-hub/commit/95731dc251cfd850866a03ee8322f1ee2a2747ba))
* **updates:** follow a channel per component, stage rollouts ([6b109df](https://github.com/Disble/stylistic-hub/commit/6b109dfb264f18b2d01633bcf39445828ca9d990))
* **updates:** install and uninstall modules on request ([50d787b](https://github.com/Disble/stylistic-hub/commit/50d787b51191693195bb54156f90306716506a52))
* **updates:** keep the update state atomically and embed the root keys ([ca4b076](https://github.com/Disble/stylistic-hub/commit/ca4b0760fa6f670471033f2455d914c776e9fc33))
* **updates:** serve the verified hub installer to electron-updater ([85b5707](https://github.com/Disble/stylistic-hub/commit/85b5707c247897f32a3b7f813260216ade9d8571))
* **updates:** verify, download and install components from the catalog ([85e1ac7](https://github.com/Disble/stylistic-hub/commit/85e1ac75fc80fa6e672d78a49ca9a440b96cde0d))
* **word:** register module manifests by content hash ([aaeee18](https://github.com/Disble/stylistic-hub/commit/aaeee18f83bb27a4e061d0d4b2c6d6814ee1d8b5))

### Bug Fixes

* **analysis:** make a replayed part completion a no-op ([40e82b1](https://github.com/Disble/stylistic-hub/commit/40e82b1bb1cc54dc54cb38dc785b48201c6843b4))
* **api:** refuse unknown fields in an analysis request ([7311666](https://github.com/Disble/stylistic-hub/commit/7311666454e97ac295832d2f140275f503d3c32d))
* **feedback:** clear the error when a failed feedback run completes ([bbcef02](https://github.com/Disble/stylistic-hub/commit/bbcef02ceca253b9285e3b14d7afde02b8569041))
* **feedback:** fail a feedback whose workflow cannot start ([20cf597](https://github.com/Disble/stylistic-hub/commit/20cf597e8e7e5d7720c43994702556f6142d8d6a))
* **keys:** keep the old key on rotation and publish key list changes ([d5266fc](https://github.com/Disble/stylistic-hub/commit/d5266fc17704cfeb2d3e749a0b18c2511da74c82))
* **modules:** drop a pending check of an uninstalled module ([02e25ae](https://github.com/Disble/stylistic-hub/commit/02e25aeabb6bac4c6d453552bccad35573139b42))
* **modules:** wait for a server that serves modules ([7de6a12](https://github.com/Disble/stylistic-hub/commit/7de6a12f0614c3769e15eac947e266112510b8c8))
* **server:** ignore Restart while a rollback runs ([9ff4025](https://github.com/Disble/stylistic-hub/commit/9ff402511ebe5f57922a75e8f67ebf6a21397e40))
* **server:** mark the analysis_part migration as an expand step ([773667b](https://github.com/Disble/stylistic-hub/commit/773667ba59281569c280f1d91324604e23f6798b))
* **server:** restore the backup at the previous version's schema ([56ce6f1](https://github.com/Disble/stylistic-hub/commit/56ce6f14dc6316e35b3c9d74156228a255bfee62))
* **server:** skip an invalid module instead of stopping ([075d42b](https://github.com/Disble/stylistic-hub/commit/075d42bb7f4c8199dccb7ff84c19f6e54e8d2139))
* **signing:** reject malformed key lists as invalid_list ([c7964df](https://github.com/Disble/stylistic-hub/commit/c7964df8311baa1bffe21135ec4519c9b39550b6))
* **signing:** verify documents with fields added by later versions ([3b3e5c4](https://github.com/Disble/stylistic-hub/commit/3b3e5c4f5fcb5106f4c58f79aa498ffabf5b486e))
* **supervisor:** halt waits for a detached backend ([d63e14f](https://github.com/Disble/stylistic-hub/commit/d63e14f7a2812ee43405b9a0d1907f7f7cc1b79d))
* **updates:** hold the server when the database cannot be read ([4d28d7c](https://github.com/Disble/stylistic-hub/commit/4d28d7c9b14bb71333c7351cd78477080c38101b))
* **updates:** keep a module's registered manifest when pruning versions ([3d55b05](https://github.com/Disble/stylistic-hub/commit/3d55b0567f9ad46898fefaf29571c61a1fe3d655))
* **updates:** load electron-updater through its default export ([dbb7e5a](https://github.com/Disble/stylistic-hub/commit/dbb7e5a79a4b8e3882b0bf5ad2f84dfdf241324e))
* **updates:** record an uninstall with an outcome older hubs read ([4551bae](https://github.com/Disble/stylistic-hub/commit/4551baede37e8c8b9baedeca3ae523c41e7cedf8))
* **updates:** reject Windows name aliases in component zips ([1703555](https://github.com/Disble/stylistic-hub/commit/1703555707592889ad48e1eb53957a324c6e28eb))
* **updates:** serialize state writes ([c57a05e](https://github.com/Disble/stylistic-hub/commit/c57a05e496024d54f472eb1b4b1e9974241a3ffa))
* **updates:** withdraw a served hub installer the channel no longer offers ([3564572](https://github.com/Disble/stylistic-hub/commit/3564572ae7e94cd2d17f5fd7e5a574a2317ecdc3))
