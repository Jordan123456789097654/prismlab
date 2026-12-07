# Credits and license

Acknowledgements for projects PrismLab builds on and the license it is published under.

## Scramjet

PrismLab includes code adapted from **Scramjet**, an experimental interception-based web proxy by [Mercury Workshop](https://github.com/MercuryWorkshop). Scramjet is the work of many contributors and is licensed under AGPL-3.0. The adapted files are listed below.

- Scramjet repository: <https://github.com/MercuryWorkshop/scramjet>
- Mercury Workshop: <https://github.com/MercuryWorkshop>

## Derived code

The following PrismLab packages contain or adapt code from Scramjet. The core types, attribute-rewriting logic, shared URL/header/cookie utilities, and service-worker controller are derived from the Scramjet codebase. A full file-by-file audit against the upstream repository history was not completed at the time of writing; files marked with an asterisk are confirmed by code inspection, and the remainder of the package is likely derived as well.

**`packages/core`** — the client-side proxy runtime:

- `src/client/attributes.ts` * — attribute-mirror system using the `scramjet-attr-` prefix convention
- `src/client/client.ts` * — `ScramjetClient` class and `ScramjetClientInit` type
- `src/client/` (remaining files) — DOM event handlers, CSP, location, selectors, text, trusted-types, WebIDL shims
- `src/shared/` — URL rewriting (`url.ts`), header handling (`headers.ts`), cookie parsing (`cookie.ts`, `set-cookie-parser.ts`), HTML rules (`htmlRules.ts`), and other shared utilities

**`packages/controller`** — the service-worker controller:

- `src/index.ts` * — imports `ScramjetFetchHandler`, `ScramjetHeaders`, `ScramjetConfig`, `ScramjetContext`, and `ScramjetFlags` from `@prismlab/core`; wraps the Scramjet service-worker controller

**Note:** a thorough audit of `packages/core/rewriter/` (the Rust/WASM JS rewriter) against Scramjet's rewriter is recommended before publication of this list.

## Other components

PrismLab uses open source libraries. Their licenses are listed in each package's own files and in the lock file.

## License

PrismLab is licensed under the **GNU Affero General Public License v3.0 only** (AGPL-3.0-only). See the [LICENSE](https://github.com/Jordan123456789097654/prismlab/blob/main/LICENSE) file.

PrismLab is AGPL-3.0-only because the adapted code from Scramjet is covered by Scramjet's AGPL-3.0 license. If you run a modified version of PrismLab that users reach over a network, you must offer them the source of that version.

## Logo

The PrismLab logo is a text wordmark in the same style as the MathLab logo.
