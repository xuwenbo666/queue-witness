# Queue Witness

A local debugger for a misleading queue log. The urgent job was added before a slow job came back from poll. Is that a priority inversion? The answer changes when the poll begins **after** the urgent insertion returns. This Knolo V5 pack pairs each diagnosis with executable evidence.

| Fixture | Urgent offer | Poll returning slow | Explanation |
| --- | --- | --- | --- |
| overlap | 3–7 | 4–8 | Possible. Put the poll first. A second poll gets urgent. |
| barrier | 3–7 | 8–9 | Impossible. Urgent must already be present and outranks slow. |

Both start with an offer of slow at 1–2. Intervals are unique ordered events, measured around each call. Try the queries `overlapping urgent offer` and `finished urgent offer`. The quoted evidence is in the two [receipt bundles](evidence/). A verified receipt checks retrieval integrity. The separate state search checks consistency of the history with the model.

## Try it in a browser

Open [lab.html](lab.html) after extracting the package. Switch from **Overlap** to **After return**, then inspect the other ten histories. The page runs the same checker locally with embedded fixtures. It has no network dependencies. Use the CLI below for receipt verification. Regenerate the page with `node scripts/make-lab.mjs` after a rebuild.

## Reproduce

Use Node 22+ with npm. The first two commands need no dependencies. Installation uses the npm registry. All tests, searches and verification run locally without a model or account.

```sh
node queue.mjs example.json
node --test
npm ci --ignore-scripts --no-audit --no-fund
npm run verify
npm run demo
```

* `example.json` is an impossible pair of peeks. One sees a better ticket, the next sees a worse one without any removal. Output includes a dead end and the number of prefix sets exhausted.
* `node compare.mjs` cross-checks the bounded search against an independent permutation oracle over 45,360 labeled histories. See [tests](test/check.test.mjs).
* `verify` checks the distributed image hash, both receipt bundles and the exact CLI verify/cite records in [verification.txt](evidence/verification.txt).
* `demo` renders the twelve synthetic [cases](cases.mjs) into an isolated files-only scope, builds with Knolo Box, checks the public export, compares pins, mounts the rebuild over MCP stdio and runs 19 targeted lookups plus two negative controls. It exports and verifies fresh receipts under `.work/`. These are regression probes, not a measure of natural-language search accuracy.
* To mount the distributed image in a host, run `node scripts/config.mjs`. Pass the printed config path to `node node_modules/@knolo/mcp/bin/knolo-mcp.mjs --config PATH`. The generated config is machine-local. Only the distributed image and policy are mounted. A host can call `knolo_search` with `{"query":"inconsistent snapshot window","limit":1}`.
* `npm run build` intentionally replaces the local evidence set after a fixture change. Refresh the README pin before publishing revised evidence. See the upstream [pack guide](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md) and [receipt guide](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/receipt-bundle.md).

## Check your own short history

Run `node queue.mjs file.json` or pipe a JSON array to `node queue.mjs`. The checker never submits or indexes this input. Start at a known empty queue, with no calls crossing either boundary. Use zero to sixteen completed calls. Each row is one call. Use unique integer positions from a single event order. Give every successful offer a fresh ASCII ticket and immutable integer priority. Lower wins. Ties may resolve either way. Rows can be shuffled.

```json
[[1,2,"offer","slow",9],[3,7,"offer","urgent",1],[4,8,"poll","slow"],[9,10,"take","urgent"]]
```

Poll removes a minimum or returns null if empty. Peek observes without removing. A completed take must remove a ticket. No bulk operations, failures, cancellation, mutable keys or pending calls. Real-time order constrains non-overlapping operations. One witness suffices. Failed prefix sets are memoized because unique offers and named removals fix the live set independently of their order. There are at most 2^n subsets. An impossible result assumes the log is complete and the model fits. A legal trace proves neither implementation correctness nor progress.

## Pin and provenance

* SHA-256 `31e7c9a5dc6cbe20570d7e976ce73ea445cd256c6972d63b335167ce36407f23`
* stateRoot `sha256-f5ad1ac9145b048cabec36af372c4975457944f36287fa63e2459a08e054086e`
* 12 original synthetic notes, 17,467 bytes. No third-party text, real logs, memory or transcripts in the pack. Code and notes generated with OpenAI Codex assistance. [Apache-2.0](LICENSE).
* Background: [Herlihy and Wing](https://www.cs.columbia.edu/~wing/publications/HerlihyWing90.pdf), [Lowe](https://doi.org/10.1002/cpe.3928), [Java PriorityBlockingQueue semantics](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/PriorityBlockingQueue.html).
