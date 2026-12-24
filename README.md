# @wooksjs/h3-adapter

<p align="center">
<img src="./docs/icon.png" height="156px"><br>
<a  href="https://github.com/wooksjs/h3-adapter/blob/main/LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" />
</a>
</p>

Use [Wooks](https://wooks.moost.org) route handlers and composables in an existing [H3](https://h3.dev) app. Requests without a Wooks route go on to H3.

## Install

```bash
npm install @wooksjs/h3-adapter @wooksjs/event-core @wooksjs/event-http wooks h3
```

## Quick start

```ts
import { H3 } from 'h3';
import { WooksH3 } from '@wooksjs/h3-adapter';
import { HttpError, useRequest, useRouteParams } from '@wooksjs/event-http';

const app = new H3();
const wooks = new WooksH3(app);

wooks.get('/hello/:name', () => {
    const { get } = useRouteParams();
    return { hello: get('name') };
});

wooks.post('/upload', async () => {
    const body = await useRequest().rawBody();
    return { received: body.length };
});

wooks.get('/protected', () => {
    throw new HttpError(403, 'Forbidden');
});

await wooks.listen(3000);
```

A handler takes no arguments: it reads the request through [composables](https://wooks.moost.org/webapp/composables/) and returns the response body.

## Next to H3 routes

`WooksH3` registers itself as H3 middleware. A request with a Wooks route is answered by Wooks; any other goes on to the next H3 middleware and routes.

```ts
import { H3, handleCors, readBody } from 'h3';
import { WooksH3 } from '@wooksjs/h3-adapter';

const app = new H3();
app.use((event) => {
    const answer = handleCors(event, { origin: '*' }); // applies to Wooks routes too
    if (answer !== false) return answer;
});

const wooks = new WooksH3(app);
wooks.get('/api/users', () => [{ id: 1, name: 'Alice' }]);

// handled by H3
app.post('/legacy', async (event) => ({ received: await readBody(event) }));

await wooks.listen(3000);
```

The adapter needs the Node.js server of H3. On other runtimes requests go straight to the routes of H3.

## Options

`new WooksH3(app, options?, wooks?)`

`options` takes everything that [`createHttpApp()`](https://wooks.moost.org/webapp/) takes (`trustProxy`, `compression`, `requestLimits`, `defaultHeaders`, `transformErrorBody`, `onNotFound`, `logger`, …), and:

| Option     | Default | Meaning                                                                                                                               |
| ---------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `raise404` | `false` | Wooks answers 404 for a path it has no route for. H3 routes are then never reached. `onNotFound` does the same with your own handler. |

`wooks` is a `Wooks` instance of your own. Without it all adapters in the process share one set of routes; pass `new Wooks()` when you create several apps, for example in tests.

## WebSockets

Create the WebSocket app before the server starts:

```ts
import { createWsApp } from '@wooksjs/event-ws';

const ws = createWsApp(wooks);
wooks.upgrade('/ws', () => ws.upgrade());
ws.onMessage('echo', '/', () => 'hello');

await wooks.listen(3000);
```

## Start and stop

```ts
await wooks.listen(3000);
await wooks.close();
```

Starts a Node.js server for the H3 app; the arguments are those of `server.listen()`. With your own server (`createServer(toNodeHandler(app))` from `h3/node`), attach WebSockets with `server.on('upgrade', wooks.getUpgradeCb())` and stop it yourself.

## Development

```bash
pnpm install
pnpm test
pnpm build
```

## License

[MIT](./LICENSE)
