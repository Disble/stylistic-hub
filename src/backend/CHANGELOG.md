# Local server changelog

## [server-v1.10.0](https://github.com/Disble/stylistic-hub/compare/server-v1.9.0...server-v1.10.0) (2027-01-02)

### Features

* **inquiry:** open every dlexa section from the editorial chat ([a53d378](https://github.com/Disble/stylistic-hub/commit/a53d3781ebfec3867286e9cdd943730b15c62486))

## [server-v1.10.0-beta.1](https://github.com/Disble/stylistic-hub/compare/server-v1.9.0...server-v1.10.0-beta.1) (2027-01-01)

### Features

* **inquiry:** open every dlexa section from the editorial chat ([a53d378](https://github.com/Disble/stylistic-hub/commit/a53d3781ebfec3867286e9cdd943730b15c62486))

## [server-v1.9.0](https://github.com/Disble/stylistic-hub/compare/server-v1.8.0...server-v1.9.0) (2027-01-01)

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
* **inquiry:** time each step of a question and quote its sources ([270173b](https://github.com/Disble/stylistic-hub/commit/270173bcc6141cebeddc615c5d7fe2e02a006129))
* **llm:** report model rounds and tool calls, and let one call name its model ([4005fc3](https://github.com/Disble/stylistic-hub/commit/4005fc35f9bd98b989c04dfda92aa4881e52a9d2))
* **mcp:** read the whole record of an experiment test ([25b0660](https://github.com/Disble/stylistic-hub/commit/25b06607494523d4649513f08f66f78d6effea11))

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
* **observability:** carry over proposals stored in the decision table ([ca6353c](https://github.com/Disble/stylistic-hub/commit/ca6353cb85cf7d1029a9eab5b5e0db4acf95de4d))
* **observability:** expand existing decision proposal tables ([002b275](https://github.com/Disble/stylistic-hub/commit/002b2758037554fb015a3f14da4e42a749e3fce3))
* **observability:** keep decisions writable by beta.3 and searchable by the original text ([3f76d8e](https://github.com/Disble/stylistic-hub/commit/3f76d8ec4ea56784e430f081022a983d5cc037e9))

## [server-v1.9.0-beta.5](https://github.com/Disble/stylistic-hub/compare/server-v1.9.0-beta.4...server-v1.9.0-beta.5) (2027-01-01)

### Features

* **mcp:** read the whole record of an experiment test ([25b0660](https://github.com/Disble/stylistic-hub/commit/25b06607494523d4649513f08f66f78d6effea11))

## [server-v1.9.0-beta.4](https://github.com/Disble/stylistic-hub/compare/server-v1.9.0-beta.3...server-v1.9.0-beta.4) (2026-12-31)

### Features

* **feedback:** record the final wording the author decided on ([3dc3a6f](https://github.com/Disble/stylistic-hub/commit/3dc3a6f63f1fba71c897bbf6761132aaa13155fc))
* **feedback:** record when an editorial suggestion was consulted ([a084353](https://github.com/Disble/stylistic-hub/commit/a084353c21cd8c467e5c25fbe3393dce090f7e2e))
* **inquiry:** offer live answers and manual cancellation ([598615b](https://github.com/Disble/stylistic-hub/commit/598615bc97b8cf3f4fde12dc08b1a8d42c8a6986))

### Bug Fixes

* **observability:** carry over proposals stored in the decision table ([ca6353c](https://github.com/Disble/stylistic-hub/commit/ca6353cb85cf7d1029a9eab5b5e0db4acf95de4d))
* **observability:** expand existing decision proposal tables ([002b275](https://github.com/Disble/stylistic-hub/commit/002b2758037554fb015a3f14da4e42a749e3fce3))
* **observability:** keep decisions writable by beta.3 and searchable by the original text ([3f76d8e](https://github.com/Disble/stylistic-hub/commit/3f76d8ec4ea56784e430f081022a983d5cc037e9))

## [server-v1.9.0-beta.3](https://github.com/Disble/stylistic-hub/compare/server-v1.9.0-beta.2...server-v1.9.0-beta.3) (2026-12-30)

### Features

* **inquiry:** offer structured alternatives to clients that ask for them ([6970cde](https://github.com/Disble/stylistic-hub/commit/6970cded9684e131b51b46c546de81c383a07364))

### Bug Fixes

* **inquiry:** keep an alternative that differs from the original on screen ([5aa60b0](https://github.com/Disble/stylistic-hub/commit/5aa60b0c9811693127535e91baf102fb117f8f41))
* **inquiry:** offer web consent on the first external reference request ([44ef554](https://github.com/Disble/stylistic-hub/commit/44ef554d0dfe45bffaa19da687f3d12273b4cd68))
* **inquiry:** recover from Exa quota with a keyless web source ([fd14e73](https://github.com/Disble/stylistic-hub/commit/fd14e7386a8ade49795ed8a585353fa1cd3205bb))
* **inquiry:** search sources conceived for writing in Spanish ([8b0923f](https://github.com/Disble/stylistic-hub/commit/8b0923fc6197149ee44c07e66b190c35d86c313f))

## [server-v1.9.0-beta.2](https://github.com/Disble/stylistic-hub/compare/server-v1.9.0-beta.1...server-v1.9.0-beta.2) (2026-12-30)

### Features

* **api:** serve live inquiry steps and the models a question can use ([2b3eabf](https://github.com/Disble/stylistic-hub/commit/2b3eabfe3a37dcaa17a342b68075a44903cdbbe4))
* **inquiry:** time each step of a question and quote its sources ([270173b](https://github.com/Disble/stylistic-hub/commit/270173bcc6141cebeddc615c5d7fe2e02a006129))
* **llm:** report model rounds and tool calls, and let one call name its model ([4005fc3](https://github.com/Disble/stylistic-hub/commit/4005fc35f9bd98b989c04dfda92aa4881e52a9d2))

### Bug Fixes

* **api:** keep the published inquiry requests in the contract ([ecbdc37](https://github.com/Disble/stylistic-hub/commit/ecbdc370a628926750bdc0e53386fc8e642ab034))
* **inquiry:** answer availability in time and resume the right lookup ([04cf4b4](https://github.com/Disble/stylistic-hub/commit/04cf4b49220d2c0d05718abdbc43cc539fde7219))

## [server-v1.9.0-beta.1](https://github.com/Disble/stylistic-hub/compare/server-v1.8.0...server-v1.9.0-beta.1) (2026-12-30)

### Features

* **api:** check scoped inquiry access without calling the model ([a76fa9c](https://github.com/Disble/stylistic-hub/commit/a76fa9ceb219d1e9e19a28b343881bd749992378))
* **api:** serve editorial inquiries behind their own module scope ([7abfe78](https://github.com/Disble/stylistic-hub/commit/7abfe78d3a77f939b50ce6093dec411ff7931a9f))
* **inquiry:** answer briefly and limit web searches per question ([5f465ae](https://github.com/Disble/stylistic-hub/commit/5f465aede5148aab5cb51f92fb193365af8f0360))
* **inquiry:** answer questions about a suggestion and keep the completed turns ([5500cd7](https://github.com/Disble/stylistic-hub/commit/5500cd7b4d69cd79c6feaf49052254b46e6a8e3d))
* **inquiry:** consult the RAE and answer with numbered sources ([1cb6eba](https://github.com/Disble/stylistic-hub/commit/1cb6ebac74a5dc7fb6e4edfb30900e779d1c4a6a))
* **inquiry:** let answers use bold and italic only ([f192919](https://github.com/Disble/stylistic-hub/commit/f192919bb20d4122802d38c11c0e5f84de504da6))
* **inquiry:** let the investigator call tools through the model port ([f693b9e](https://github.com/Disble/stylistic-hub/commit/f693b9e66c0308c3992e6b9301c80d0208ce8c6f))
* **inquiry:** search the web only for questions the author allows ([e878272](https://github.com/Disble/stylistic-hub/commit/e878272e9f41cdede45c1fdf10c9c8a8d8b7fd2c))

### Bug Fixes

* **inquiry:** ask for the final answer when a response is cut ([83b7bb9](https://github.com/Disble/stylistic-hub/commit/83b7bb98a89729463d68608831fac788750f49fb))
* **inquiry:** leave no citation without its source ([86b2a2b](https://github.com/Disble/stylistic-hub/commit/86b2a2be6b98b5573f238769f0f6a8d1a44849b2))
* **inquiry:** refuse redirects and answers given before reading the sources ([62d861e](https://github.com/Disble/stylistic-hub/commit/62d861eacfc7075086c68f8c8ca6fd66249300cf))

## [server-v1.8.0](https://github.com/Disble/stylistic-hub/compare/server-v1.7.0...server-v1.8.0) (2026-12-24)

### Features

* **api:** developer switches gate the agent's experiment tools ([5de7aff](https://github.com/Disble/stylistic-hub/commit/5de7aff4e52777a250cb5cea3fbbb9d5a40c0edb))
* **api:** open experiments from recorded suggestions ([1385391](https://github.com/Disble/stylistic-hub/commit/1385391c4e426ef88fbf27cad74a4686efbd5e90))
* **api:** the agent builds a card and reads the user's comment on it ([27eeb29](https://github.com/Disble/stylistic-hub/commit/27eeb298ad2a228bd29770e3b9183bb58a36e072))
* **api:** the agent places cards on an experiment's canvas ([eea4cc0](https://github.com/Disble/stylistic-hub/commit/eea4cc006e83363ab99ca2e2fa96e34c89592351))
* **api:** the hub closes an experiment and reads a test's record ([817ffd5](https://github.com/Disble/stylistic-hub/commit/817ffd5fe1c8360393079d7c5b02bfc18c823246))
* **api:** the hub starts a planned test, the agent only plans ([b35e9b7](https://github.com/Disble/stylistic-hub/commit/b35e9b7150904a2eb273cc76d3984632d4994a9a))
* **experiments:** persist experiment questions and test expectations ([4ea301b](https://github.com/Disble/stylistic-hub/commit/4ea301b55dc0d36a695e3d63487723803d304932))
* **experiments:** replay recorded model steps outside analysis parts ([949f273](https://github.com/Disble/stylistic-hub/commit/949f273d0a9c99f64df99b4f22a271c25d17d5d0))
* **experiments:** replay recorded parts, compare them and run tests over MCP ([c1fb64b](https://github.com/Disble/stylistic-hub/commit/c1fb64b94bbc910ba8abb62079091bb563f71a2e))
* **metrics:** open Explore from Metrics and narrow it to the latest run ([69500ef](https://github.com/Disble/stylistic-hub/commit/69500efb3bfce5715a0ff58bc839d4006a224360))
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

* **experiments:** refuse a test whose change or watched point would be dropped ([0b3f6a7](https://github.com/Disble/stylistic-hub/commit/0b3f6a7d50dc821b5b3c0b0effc6121fa0333233))
* **mcp:** answer an analysis an agent can read, and its texts one at a time ([32d8b68](https://github.com/Disble/stylistic-hub/commit/32d8b68ebb774bb92a53d634e0d1c93e2e4bb1ca))
* **observability:** count a day of the series in the computer's time zone ([6b9d47d](https://github.com/Disble/stylistic-hub/commit/6b9d47df4d91d3587b5a5cb985d9fbb7be0e4ff0))
* **observability:** list long analyses and refuse numbers the record cannot hold ([20db99d](https://github.com/Disble/stylistic-hub/commit/20db99d7d672e6375b5d20fd4832c8e48bfe2dce))
* **observability:** load DuckDB with the first row, not with the backend ([d5b52d9](https://github.com/Disble/stylistic-hub/commit/d5b52d9b3704747a212f8c0f3f99a46a482b57e3))

## [server-v1.8.0-beta.2](https://github.com/Disble/stylistic-hub/compare/server-v1.8.0-beta.1...server-v1.8.0-beta.2) (2026-12-21)

### Features

* **api:** developer switches gate the agent's experiment tools ([5de7aff](https://github.com/Disble/stylistic-hub/commit/5de7aff4e52777a250cb5cea3fbbb9d5a40c0edb))
* **api:** open experiments from recorded suggestions ([1385391](https://github.com/Disble/stylistic-hub/commit/1385391c4e426ef88fbf27cad74a4686efbd5e90))
* **api:** the agent builds a card and reads the user's comment on it ([27eeb29](https://github.com/Disble/stylistic-hub/commit/27eeb298ad2a228bd29770e3b9183bb58a36e072))
* **api:** the agent places cards on an experiment's canvas ([eea4cc0](https://github.com/Disble/stylistic-hub/commit/eea4cc006e83363ab99ca2e2fa96e34c89592351))
* **api:** the hub closes an experiment and reads a test's record ([817ffd5](https://github.com/Disble/stylistic-hub/commit/817ffd5fe1c8360393079d7c5b02bfc18c823246))
* **api:** the hub starts a planned test, the agent only plans ([b35e9b7](https://github.com/Disble/stylistic-hub/commit/b35e9b7150904a2eb273cc76d3984632d4994a9a))
* **experiments:** persist experiment questions and test expectations ([4ea301b](https://github.com/Disble/stylistic-hub/commit/4ea301b55dc0d36a695e3d63487723803d304932))
* **experiments:** replay recorded model steps outside analysis parts ([949f273](https://github.com/Disble/stylistic-hub/commit/949f273d0a9c99f64df99b4f22a271c25d17d5d0))
* **experiments:** replay recorded parts, compare them and run tests over MCP ([c1fb64b](https://github.com/Disble/stylistic-hub/commit/c1fb64b94bbc910ba8abb62079091bb563f71a2e))

### Bug Fixes

* **experiments:** refuse a test whose change or watched point would be dropped ([0b3f6a7](https://github.com/Disble/stylistic-hub/commit/0b3f6a7d50dc821b5b3c0b0effc6121fa0333233))

## [server-v1.8.0-beta.1](https://github.com/Disble/stylistic-hub/compare/server-v1.7.0...server-v1.8.0-beta.1) (2026-12-19)

### Features

* **metrics:** open Explore from Metrics and narrow it to the latest run ([69500ef](https://github.com/Disble/stylistic-hub/commit/69500efb3bfce5715a0ff58bc839d4006a224360))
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

* **mcp:** answer an analysis an agent can read, and its texts one at a time ([32d8b68](https://github.com/Disble/stylistic-hub/commit/32d8b68ebb774bb92a53d634e0d1c93e2e4bb1ca))
* **observability:** count a day of the series in the computer's time zone ([6b9d47d](https://github.com/Disble/stylistic-hub/commit/6b9d47df4d91d3587b5a5cb985d9fbb7be0e4ff0))
* **observability:** list long analyses and refuse numbers the record cannot hold ([20db99d](https://github.com/Disble/stylistic-hub/commit/20db99d7d672e6375b5d20fd4832c8e48bfe2dce))
* **observability:** load DuckDB with the first row, not with the backend ([d5b52d9](https://github.com/Disble/stylistic-hub/commit/d5b52d9b3704747a212f8c0f3f99a46a482b57e3))

## [server-v1.7.0](https://github.com/Disble/stylistic-hub/compare/server-v1.6.1...server-v1.7.0) (2026-12-18)

### Features

* **analysis:** label suggestions by the case the corrector declares ([e5c37e6](https://github.com/Disble/stylistic-hub/commit/e5c37e66793c4080ebb215f79773298a8c984c86))
* **backend:** serve plugin modules over a local plain-HTTP access ([35f639d](https://github.com/Disble/stylistic-hub/commit/35f639d57ae01a87f5ee2f0fa907d2546942b91e))
* **modules:** install an Obsidian plugin module into a vault ([9ea9d2f](https://github.com/Disble/stylistic-hub/commit/9ea9d2fe495a9ce19fa525171d9056457a0767e1))

### Bug Fixes

* **backend:** serve the local access on 127.0.0.1 only, so its identity proof cannot be relayed ([141f612](https://github.com/Disble/stylistic-hub/commit/141f612bb79bc354d7060050f1897a1d67838c9d))
* **modules:** create nothing outside a vault when its plugins folder is a link ([6a91286](https://github.com/Disble/stylistic-hub/commit/6a91286931f86b31f8783329ac6739b9198cabf3))

## [server-v1.7.0-beta.2](https://github.com/Disble/stylistic-hub/compare/server-v1.7.0-beta.1...server-v1.7.0-beta.2) (2026-12-18)

### Features

* **backend:** serve plugin modules over a local plain-HTTP access ([35f639d](https://github.com/Disble/stylistic-hub/commit/35f639d57ae01a87f5ee2f0fa907d2546942b91e))
* **modules:** install an Obsidian plugin module into a vault ([9ea9d2f](https://github.com/Disble/stylistic-hub/commit/9ea9d2fe495a9ce19fa525171d9056457a0767e1))

### Bug Fixes

* **backend:** serve the local access on 127.0.0.1 only, so its identity proof cannot be relayed ([141f612](https://github.com/Disble/stylistic-hub/commit/141f612bb79bc354d7060050f1897a1d67838c9d))
* **modules:** create nothing outside a vault when its plugins folder is a link ([6a91286](https://github.com/Disble/stylistic-hub/commit/6a91286931f86b31f8783329ac6739b9198cabf3))

## [server-v1.7.0-beta.1](https://github.com/Disble/stylistic-hub/compare/server-v1.6.1...server-v1.7.0-beta.1) (2026-12-18)

### Features

* **analysis:** label suggestions by the case the corrector declares ([e5c37e6](https://github.com/Disble/stylistic-hub/commit/e5c37e66793c4080ebb215f79773298a8c984c86))

## [server-v1.6.1](https://github.com/Disble/stylistic-hub/compare/server-v1.6.0...server-v1.6.1) (2026-12-15)

### Bug Fixes

* **analysis:** stop treating a comma between juxtaposed clauses as an error ([5410950](https://github.com/Disble/stylistic-hub/commit/54109508d5dc1f00fb7c2f2769f01515444086d0))

## [server-v1.6.1-beta.1](https://github.com/Disble/stylistic-hub/compare/server-v1.6.0...server-v1.6.1-beta.1) (2026-12-15)

### Bug Fixes

* **analysis:** stop treating a comma between juxtaposed clauses as an error ([5410950](https://github.com/Disble/stylistic-hub/commit/54109508d5dc1f00fb7c2f2769f01515444086d0))

## [server-v1.6.0](https://github.com/Disble/stylistic-hub/compare/server-v1.5.0...server-v1.6.0) (2026-12-14)

### Features

* **analysis:** quote the DPD on the semicolon and the colon for every genre ([84c4631](https://github.com/Disble/stylistic-hub/commit/84c463141a7fc64d22b7ca176fe367d44d905ebb))
* **backend:** choose a model per pipeline step and expose the pipeline ([3de0aca](https://github.com/Disble/stylistic-hub/commit/3de0acaa04029ecde89427683af345c34b6d142f))
* **backend:** let the model merge, pass through or discard the static findings ([fae30a1](https://github.com/Disble/stylistic-hub/commit/fae30a14abe0618d354f42b0f3d040650448ec29))
* **backend:** record LanguageTool's checks and the echoes before each part ([473c77b](https://github.com/Disble/stylistic-hub/commit/473c77b3602521a55692b38988d37038f9a0e1e1))
* **backend:** store per-step pipeline settings ([7df4e1e](https://github.com/Disble/stylistic-hub/commit/7df4e1ee8baad10057f19f1e900fb95e3e28b239))
* **backend:** switch LanguageTool and the style habits by Quick checks group ([e4f6a38](https://github.com/Disble/stylistic-hub/commit/e4f6a38e0bb29e9cd9609a5f63b4354d8b3b6b9b))
* **hub:** add Quick checks with spelling and style habits switches (T7) ([322301d](https://github.com/Disble/stylistic-hub/commit/322301d22a83b662d0dd59642e06c26162445818))
* **hub:** match the Workflow screen to the approved mockup ([22edd9f](https://github.com/Disble/stylistic-hub/commit/22edd9f0b19f7ac035b36444858875517a051feb))
* **hub:** run LanguageTool on demand under the supervisor ([2a59170](https://github.com/Disble/stylistic-hub/commit/2a59170f93976211745520be59bbc7fffc39f185))
* **pipeline:** describe the analysis pipeline as a step catalog ([6078146](https://github.com/Disble/stylistic-hub/commit/6078146001894fbb049a7871482b1318280b1aac))
* **server:** list the running analyses for the hub ([fd91938](https://github.com/Disble/stylistic-hub/commit/fd919388f2f289dfb7f94801f0001e15dced0f53))
* **server:** report the Quick checks pass in an analysis's progress ([4a2c137](https://github.com/Disble/stylistic-hub/commit/4a2c13719df0705f117d9a16728e929c9991a58d))
* **stylistic-lint:** flag the worn-out phrases that proved precise on the novel ([44b4188](https://github.com/Disble/stylistic-hub/commit/44b41880b39ed35d6a16929071793569827f5e5a))

### Bug Fixes

* **analysis:** allow a mid-statement narrator aside in lowercase (DPD raya 2.3e) ([057f135](https://github.com/Disble/stylistic-hub/commit/057f1354ab3e4d8736085f2161b58482493c27a4))
* **backend:** skip a step setting that is not JSON ([6426f86](https://github.com/Disble/stylistic-hub/commit/6426f86715b5ed258e19109c9e59f0b66057e897))
* clear the SonarCloud findings of the Workflow branch ([122eed0](https://github.com/Disble/stylistic-hub/commit/122eed02965d2cff14f5eaa2b413955d1ea8e246))
* **hub:** keep the step models when the confirmation is dismissed ([59e14d6](https://github.com/Disble/stylistic-hub/commit/59e14d69832d021f7f8411f6f91e0664af11f701))
* **server:** declare the progress pass an extensible enum ([b0883b2](https://github.com/Disble/stylistic-hub/commit/b0883b2ac7e9f2c9a0e930af2b9c14c83581bb47))

## [server-v1.6.0-beta.5](https://github.com/Disble/stylistic-hub/compare/server-v1.6.0-beta.4...server-v1.6.0-beta.5) (2026-12-14)

### Features

* **analysis:** quote the DPD on the semicolon and the colon for every genre ([84c4631](https://github.com/Disble/stylistic-hub/commit/84c463141a7fc64d22b7ca176fe367d44d905ebb))

## [server-v1.6.0-beta.4](https://github.com/Disble/stylistic-hub/compare/server-v1.6.0-beta.3...server-v1.6.0-beta.4) (2026-12-14)

### Features

* **server:** report the Quick checks pass in an analysis's progress ([4a2c137](https://github.com/Disble/stylistic-hub/commit/4a2c13719df0705f117d9a16728e929c9991a58d))

### Bug Fixes

* **server:** declare the progress pass an extensible enum ([b0883b2](https://github.com/Disble/stylistic-hub/commit/b0883b2ac7e9f2c9a0e930af2b9c14c83581bb47))

## [server-v1.6.0-beta.3](https://github.com/Disble/stylistic-hub/compare/server-v1.6.0-beta.2...server-v1.6.0-beta.3) (2026-12-14)

### Bug Fixes

* **analysis:** allow a mid-statement narrator aside in lowercase (DPD raya 2.3e) ([057f135](https://github.com/Disble/stylistic-hub/commit/057f1354ab3e4d8736085f2161b58482493c27a4))

## [server-v1.6.0-beta.2](https://github.com/Disble/stylistic-hub/compare/server-v1.6.0-beta.1...server-v1.6.0-beta.2) (2026-12-14)

### Features

* **server:** list the running analyses for the hub ([fd91938](https://github.com/Disble/stylistic-hub/commit/fd919388f2f289dfb7f94801f0001e15dced0f53))

## [server-v1.6.0-beta.1](https://github.com/Disble/stylistic-hub/compare/server-v1.5.0...server-v1.6.0-beta.1) (2026-12-14)

### Features

* **backend:** choose a model per pipeline step and expose the pipeline ([3de0aca](https://github.com/Disble/stylistic-hub/commit/3de0acaa04029ecde89427683af345c34b6d142f))
* **backend:** let the model merge, pass through or discard the static findings ([fae30a1](https://github.com/Disble/stylistic-hub/commit/fae30a14abe0618d354f42b0f3d040650448ec29))
* **backend:** record LanguageTool's checks and the echoes before each part ([473c77b](https://github.com/Disble/stylistic-hub/commit/473c77b3602521a55692b38988d37038f9a0e1e1))
* **backend:** store per-step pipeline settings ([7df4e1e](https://github.com/Disble/stylistic-hub/commit/7df4e1ee8baad10057f19f1e900fb95e3e28b239))
* **backend:** switch LanguageTool and the style habits by Quick checks group ([e4f6a38](https://github.com/Disble/stylistic-hub/commit/e4f6a38e0bb29e9cd9609a5f63b4354d8b3b6b9b))
* **hub:** add Quick checks with spelling and style habits switches (T7) ([322301d](https://github.com/Disble/stylistic-hub/commit/322301d22a83b662d0dd59642e06c26162445818))
* **hub:** match the Workflow screen to the approved mockup ([22edd9f](https://github.com/Disble/stylistic-hub/commit/22edd9f0b19f7ac035b36444858875517a051feb))
* **hub:** run LanguageTool on demand under the supervisor ([2a59170](https://github.com/Disble/stylistic-hub/commit/2a59170f93976211745520be59bbc7fffc39f185))
* **pipeline:** describe the analysis pipeline as a step catalog ([6078146](https://github.com/Disble/stylistic-hub/commit/6078146001894fbb049a7871482b1318280b1aac))
* **stylistic-lint:** flag the worn-out phrases that proved precise on the novel ([44b4188](https://github.com/Disble/stylistic-hub/commit/44b41880b39ed35d6a16929071793569827f5e5a))

### Bug Fixes

* **backend:** skip a step setting that is not JSON ([6426f86](https://github.com/Disble/stylistic-hub/commit/6426f86715b5ed258e19109c9e59f0b66057e897))
* clear the SonarCloud findings of the Workflow branch ([122eed0](https://github.com/Disble/stylistic-hub/commit/122eed02965d2cff14f5eaa2b413955d1ea8e246))
* **hub:** keep the step models when the confirmation is dismissed ([59e14d6](https://github.com/Disble/stylistic-hub/commit/59e14d69832d021f7f8411f6f91e0664af11f701))

## [server-v1.5.0](https://github.com/Disble/stylistic-hub/compare/server-v1.4.0...server-v1.5.0) (2026-12-13)

### Features

* **analysis:** report live progress and update the profile in the background ([1423633](https://github.com/Disble/stylistic-hub/commit/14236335173e8dfa202f0f19f9cc49b3e690e147))

### Bug Fixes

* **analysis:** keep no progress after an analysis ends and record only new sections ([76fa02d](https://github.com/Disble/stylistic-hub/commit/76fa02dd4bd2449a4c633641424c31096b40e083))

## [server-v1.5.0-beta.1](https://github.com/Disble/stylistic-hub/compare/server-v1.4.0...server-v1.5.0-beta.1) (2026-12-13)

### Features

* **analysis:** report live progress and update the profile in the background ([1423633](https://github.com/Disble/stylistic-hub/commit/14236335173e8dfa202f0f19f9cc49b3e690e147))

### Bug Fixes

* **analysis:** keep no progress after an analysis ends and record only new sections ([76fa02d](https://github.com/Disble/stylistic-hub/commit/76fa02dd4bd2449a4c633641424c31096b40e083))

## [server-v1.4.0](https://github.com/Disble/stylistic-hub/compare/server-v1.3.0...server-v1.4.0) (2026-12-13)

### Features

* **analysis:** carry the conventions a text keeps into the profile update ([d55e608](https://github.com/Disble/stylistic-hub/commit/d55e608a4fc9acb3ad952a889d0751d6f48331cf))
* **analysis:** restore the Bustos corrector and stop it inventing norms ([97a1888](https://github.com/Disble/stylistic-hub/commit/97a18883b4f42f791357f296d99f197aff8966b4))
* **hub:** show what Pi is doing, send it images and render its Markdown ([e302fb9](https://github.com/Disble/stylistic-hub/commit/e302fb979690c30f5182f0daf6dab6703a20e4da))
* **prompts:** keep a text consistent with the conventions its profile learns ([e9759c5](https://github.com/Disble/stylistic-hub/commit/e9759c51d271e52c7da3dd6bb3505deeb3aa348b))
* **server:** ask providers for their fast tier when the user turns it on ([92da9db](https://github.com/Disble/stylistic-hub/commit/92da9db35c318e732b1430b34a208f302b16e16b))

### Bug Fixes

* **analysis:** keep the corrector's examples within what the DPD states ([2cb4230](https://github.com/Disble/stylistic-hub/commit/2cb4230024d5bd99e29b86ba180ee7edaaa813a2))
* **profile:** let the author's feedback correct a hallucinated live pattern ([e47ff2e](https://github.com/Disble/stylistic-hub/commit/e47ff2eaeadf063b1c2d8d93ef2df5d00b156867))

## [server-v1.4.0-beta.4](https://github.com/Disble/stylistic-hub/compare/server-v1.4.0-beta.3...server-v1.4.0-beta.4) (2026-12-12)

### Features

* **analysis:** carry the conventions a text keeps into the profile update ([d55e608](https://github.com/Disble/stylistic-hub/commit/d55e608a4fc9acb3ad952a889d0751d6f48331cf))
* **prompts:** keep a text consistent with the conventions its profile learns ([e9759c5](https://github.com/Disble/stylistic-hub/commit/e9759c51d271e52c7da3dd6bb3505deeb3aa348b))

## [server-v1.4.0-beta.3](https://github.com/Disble/stylistic-hub/compare/server-v1.4.0-beta.2...server-v1.4.0-beta.3) (2026-12-12)

### Features

* **server:** ask providers for their fast tier when the user turns it on ([92da9db](https://github.com/Disble/stylistic-hub/commit/92da9db35c318e732b1430b34a208f302b16e16b))

## [server-v1.4.0-beta.2](https://github.com/Disble/stylistic-hub/compare/server-v1.4.0-beta.1...server-v1.4.0-beta.2) (2026-12-12)

### Features

* **analysis:** restore the Bustos corrector and stop it inventing norms ([97a1888](https://github.com/Disble/stylistic-hub/commit/97a18883b4f42f791357f296d99f197aff8966b4))

### Bug Fixes

* **analysis:** keep the corrector's examples within what the DPD states ([2cb4230](https://github.com/Disble/stylistic-hub/commit/2cb4230024d5bd99e29b86ba180ee7edaaa813a2))
* **profile:** let the author's feedback correct a hallucinated live pattern ([e47ff2e](https://github.com/Disble/stylistic-hub/commit/e47ff2eaeadf063b1c2d8d93ef2df5d00b156867))

## [server-v1.4.0-beta.1](https://github.com/Disble/stylistic-hub/compare/server-v1.3.0...server-v1.4.0-beta.1) (2026-12-12)

### Features

* **hub:** show what Pi is doing, send it images and render its Markdown ([e302fb9](https://github.com/Disble/stylistic-hub/commit/e302fb979690c30f5182f0daf6dab6703a20e4da))

## [server-v1.3.0](https://github.com/Disble/stylistic-hub/compare/server-v1.2.1...server-v1.3.0) (2026-12-12)

### Features

* **api:** list, edit, rename and propose document profiles ([81cdc1d](https://github.com/Disble/stylistic-hub/commit/81cdc1dc46a6e61d43d417bb252889f5ed777b1f))

## [server-v1.3.0-beta.1](https://github.com/Disble/stylistic-hub/compare/server-v1.2.1...server-v1.3.0-beta.1) (2026-12-12)

### Features

* **api:** list, edit, rename and propose document profiles ([81cdc1d](https://github.com/Disble/stylistic-hub/commit/81cdc1dc46a6e61d43d417bb252889f5ed777b1f))

## [server-v1.2.1](https://github.com/Disble/stylistic-hub/compare/server-v1.2.0...server-v1.2.1) (2026-12-11)

### Bug Fixes

* **analysis:** keep only suggestions the add-in can place ([ddb87ad](https://github.com/Disble/stylistic-hub/commit/ddb87ad098bf4400557bfe0bbae204a09acaf069))

## [server-v1.2.1-beta.1](https://github.com/Disble/stylistic-hub/compare/server-v1.2.0...server-v1.2.1-beta.1) (2026-12-11)

### Bug Fixes

* **analysis:** keep only suggestions the add-in can place ([ddb87ad](https://github.com/Disble/stylistic-hub/commit/ddb87ad098bf4400557bfe0bbae204a09acaf069))

## [server-v1.2.0](https://github.com/Disble/stylistic-hub/compare/server-v1.1.0...server-v1.2.0) (2026-12-01)

### Features

* **api:** log task-pane locate failures behind an opt-in switch ([abbf8e1](https://github.com/Disble/stylistic-hub/commit/abbf8e15e49dfb7d642779d92b7f2947baae1b97))
* **api:** widen the task-pane failure log to apply failures ([479842a](https://github.com/Disble/stylistic-hub/commit/479842a76edc53162c97f4dfe8d7c89b0cd6e6a4))

## [server-v1.2.0-beta.1](https://github.com/Disble/stylistic-hub/compare/server-v1.1.0...server-v1.2.0-beta.1) (2026-11-30)

### Features

* **api:** log task-pane locate failures behind an opt-in switch ([abbf8e1](https://github.com/Disble/stylistic-hub/commit/abbf8e15e49dfb7d642779d92b7f2947baae1b97))
* **api:** widen the task-pane failure log to apply failures ([479842a](https://github.com/Disble/stylistic-hub/commit/479842a76edc53162c97f4dfe8d7c89b0cd6e6a4))

## [server-v1.1.0](https://github.com/Disble/stylistic-hub/compare/server-v1.0.1...server-v1.1.0) (2026-11-24)

### Features

* **server:** move the hub to port 41730 ([7487d4a](https://github.com/Disble/stylistic-hub/commit/7487d4a9a2450ec2532dc0b929675d43a8e80388))

## [server-v1.1.0-beta.1](https://github.com/Disble/stylistic-hub/compare/server-v1.0.1...server-v1.1.0-beta.1) (2026-11-24)

### Features

* **server:** move the hub to port 41730 ([7487d4a](https://github.com/Disble/stylistic-hub/commit/7487d4a9a2450ec2532dc0b929675d43a8e80388))

## [server-v1.0.1](https://github.com/Disble/stylistic-hub/compare/server-v1.0.0...server-v1.0.1) (2026-10-29)

### Bug Fixes

* **addin:** reload a task pane Word opened without its host bridge ([ae6a895](https://github.com/Disble/stylistic-hub/commit/ae6a8958753f82712792ce4be973a4bbe83c1d73))

## [server-v1.0.1-beta.1](https://github.com/Disble/stylistic-hub/compare/server-v1.0.0...server-v1.0.1-beta.1) (2026-10-21)

### Bug Fixes

* **addin:** reload a task pane Word opened without its host bridge ([ae6a895](https://github.com/Disble/stylistic-hub/commit/ae6a8958753f82712792ce4be973a4bbe83c1d73))

## [server-v1.0.0](https://github.com/Disble/stylistic-hub/compare/server-v0.0.1...server-v1.0.0) (2026-10-18)

### ⚠ BREAKING CHANGES

* **api:** between the v1 documents before and after.

### Features

* **release:** pack and sign the server as a component artifact ([a462017](https://github.com/Disble/stylistic-hub/commit/a462017a35ac61316e8c956fd225f0b826d8c167))
* **server:** record the minimum reader schema and back up before migrating ([53969f4](https://github.com/Disble/stylistic-hub/commit/53969f43c5a1825f05404acf5309ddee3d415c7d))
* **server:** scope module tokens to their declared API groups ([201f96e](https://github.com/Disble/stylistic-hub/commit/201f96ef856e6ad5a7ed720b750235dcfcad4f90))
* **server:** serve each module under /m/<id>/ and list them ([7632476](https://github.com/Disble/stylistic-hub/commit/76324766f76d9b8917175aba5233d1b9c5d4055e))

### Bug Fixes

* **analysis:** make a replayed part completion a no-op ([40e82b1](https://github.com/Disble/stylistic-hub/commit/40e82b1bb1cc54dc54cb38dc785b48201c6843b4))
* **api:** refuse unknown fields in an analysis request ([7311666](https://github.com/Disble/stylistic-hub/commit/7311666454e97ac295832d2f140275f503d3c32d))
* **feedback:** clear the error when a failed feedback run completes ([bbcef02](https://github.com/Disble/stylistic-hub/commit/bbcef02ceca253b9285e3b14d7afde02b8569041))
* **feedback:** fail a feedback whose workflow cannot start ([20cf597](https://github.com/Disble/stylistic-hub/commit/20cf597e8e7e5d7720c43994702556f6142d8d6a))
* **server:** mark the analysis_part migration as an expand step ([773667b](https://github.com/Disble/stylistic-hub/commit/773667ba59281569c280f1d91324604e23f6798b))
* **server:** skip an invalid module instead of stopping ([075d42b](https://github.com/Disble/stylistic-hub/commit/075d42bb7f4c8199dccb7ff84c19f6e54e8d2139))

## [server-v1.0.0-beta.2](https://github.com/Disble/stylistic-hub/compare/server-v1.0.0-beta.1...server-v1.0.0-beta.2) (2026-10-18)

### Features

* **server:** scope module tokens to their declared API groups ([201f96e](https://github.com/Disble/stylistic-hub/commit/201f96ef856e6ad5a7ed720b750235dcfcad4f90))
* **server:** serve each module under /m/<id>/ and list them ([7632476](https://github.com/Disble/stylistic-hub/commit/76324766f76d9b8917175aba5233d1b9c5d4055e))

### Bug Fixes

* **server:** skip an invalid module instead of stopping ([075d42b](https://github.com/Disble/stylistic-hub/commit/075d42bb7f4c8199dccb7ff84c19f6e54e8d2139))

## [server-v1.0.0-beta.1](https://github.com/Disble/stylistic-hub/compare/server-v0.1.0-beta.2...server-v1.0.0-beta.1) (2026-10-18)

### ⚠ BREAKING CHANGES

* **api:** between the v1 documents before and after.

### Bug Fixes

* **analysis:** make a replayed part completion a no-op ([40e82b1](https://github.com/Disble/stylistic-hub/commit/40e82b1bb1cc54dc54cb38dc785b48201c6843b4))
* **api:** refuse unknown fields in an analysis request ([7311666](https://github.com/Disble/stylistic-hub/commit/7311666454e97ac295832d2f140275f503d3c32d))
* **feedback:** clear the error when a failed feedback run completes ([bbcef02](https://github.com/Disble/stylistic-hub/commit/bbcef02ceca253b9285e3b14d7afde02b8569041))
* **feedback:** fail a feedback whose workflow cannot start ([20cf597](https://github.com/Disble/stylistic-hub/commit/20cf597e8e7e5d7720c43994702556f6142d8d6a))
* **server:** mark the analysis_part migration as an expand step ([773667b](https://github.com/Disble/stylistic-hub/commit/773667ba59281569c280f1d91324604e23f6798b))

## [server-v0.1.0-beta.2](https://github.com/Disble/stylistic-hub/compare/server-v0.1.0-beta.1...server-v0.1.0-beta.2) (2026-10-18)

### Features

* **server:** record the minimum reader schema and back up before migrating ([53969f4](https://github.com/Disble/stylistic-hub/commit/53969f43c5a1825f05404acf5309ddee3d415c7d))

## [server-v0.1.0-beta.1](https://github.com/Disble/stylistic-hub/compare/server-v0.0.1...server-v0.1.0-beta.1) (2026-10-18)

### Features

* **release:** pack and sign the server as a component artifact ([a462017](https://github.com/Disble/stylistic-hub/commit/a462017a35ac61316e8c956fd225f0b826d8c167))
