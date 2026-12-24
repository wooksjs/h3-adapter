# 0.8.0 (2026-12-24)

- Works with wooks 0.8; all options of `createHttpApp()` take effect (`trustProxy`, `compression`, `transformErrorBody`, `resolveLocale` and `exposeErrors` were ignored).
- WebSockets work through `listen()`.
- A `Wooks` instance can be passed as the third argument.
- The text of unexpected errors is not sent to the client.
- Uses the official Node.js bridge of H3; headers set by earlier middleware reach the answers of Wooks; `listen()` serves the H3 app too.

# [0.1.0](https://github.com/wooksjs/h3-adapter/compare/v0.0.1-alpha.0...v0.1.0) (2022-11-23)



## 0.0.1-alpha.0 (2022-11-09)


### Features

* h3 adapter ([50e96da](https://github.com/wooksjs/h3-adapter/commit/50e96dafc835347194dde3ab7b582a2d52b0aac7))



