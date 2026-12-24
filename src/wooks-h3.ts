import type { TWooksHttpOptions } from '@wooksjs/event-http';
import { WooksHttp } from '@wooksjs/event-http';
import type { H3, H3Event, Middleware } from 'h3';
import { fromNodeHandler } from 'h3';
import { toNodeHandler } from 'h3/node';
import { createServer } from 'http';
import type { IncomingMessage, RequestListener, ServerResponse } from 'http';
import type { Wooks, WooksAdapterBase } from 'wooks';

export interface TWooksH3Options extends TWooksHttpOptions {
    /**
     * When true, respond with 404 for unmatched Wooks routes
     * instead of passing to the next H3 handler.
     * @default false
     */
    raise404?: boolean;
}

/**
 * H3 adapter for Wooks.
 *
 * Uses Wooks routing and composables on top of an H3 application (Node.js server only).
 * Registers itself as H3 middleware — requests matching Wooks routes
 * are handled by Wooks; unmatched requests fall through to H3.
 * Takes all options of `createHttpApp()`.
 *
 * @example
 * ```ts
 * import { H3 } from 'h3'
 * import { WooksH3 } from '@wooksjs/h3-adapter'
 * import { useRouteParams } from '@wooksjs/event-http'
 *
 * const app = new H3()
 * const wooks = new WooksH3(app)
 *
 * wooks.get('/hello/:name', () => {
 *     const { get } = useRouteParams()
 *     return { hello: get('name') }
 * })
 *
 * wooks.listen(3000)
 * ```
 */
export class WooksH3 extends WooksHttp {
    constructor(
        protected h3App: H3,
        protected h3Opts: TWooksH3Options = {},
        wooks?: Wooks | WooksAdapterBase,
    ) {
        super(h3Opts, wooks);
        this.h3App.use(this.getH3Middleware());
    }

    /**
     * Starts a Node.js server for the H3 app and returns a promise that resolves when listening.
     * WebSocket upgrades are wired when a WebSocket adapter was created before.
     */
    override listen(...args: unknown[]): Promise<void> {
        const server = createServer(toNodeHandler(this.h3App) as RequestListener);
        this.attachServer(server);
        if (this.hasUpgradeHandler()) {
            server.on('upgrade', this.getUpgradeCb());
        }
        return new Promise((resolve, reject) => {
            server.once('listening', () => resolve());
            server.once('error', reject);
            (server.listen as (...a: unknown[]) => unknown)(...args);
        });
    }

    /**
     * Returns H3 middleware that routes requests through Wooks.
     * Matched routes are handled by Wooks; unmatched requests call `next()`.
     */
    getH3Middleware(): Middleware {
        const { raise404, onNotFound } = this.h3Opts;
        const answerAll = raise404 || onNotFound ? this.getServerCb() : undefined;

        return (event: H3Event, next: () => unknown) => {
            const res = event.runtime?.node?.res as ServerResponse | undefined;
            if (!res) {
                return next();
            }
            let passed = false;
            // h3 waits until the response is finished
            const run = fromNodeHandler((req, _res, pass) => {
                // set by H3 middleware before this one
                for (const [name, value] of event.res.headers) {
                    if (name !== 'set-cookie') {
                        res.setHeader(name, value);
                    }
                }
                const cookies = event.res.headers.getSetCookie();
                if (cookies.length > 0) {
                    res.setHeader('set-cookie', cookies);
                }
                const handle =
                    answerAll ??
                    this.getServerCb(() => {
                        passed = true;
                        for (const name of event.res.headers.keys()) {
                            res.removeHeader(name);
                        }
                        pass();
                    });
                handle(req as IncomingMessage, res);
            });
            return Promise.resolve(run(event)).then((result) => (passed ? next() : result));
        };
    }
}
