# CRDT and HLC Helpers {#crdt}

`@rstore/core` exports the building blocks rstore uses to merge concurrent edits: Hybrid Logical Clocks (HLC) to order events, field-level Last-Writer-Wins (LWW) merging, and text diff, merge and rebase helpers. They are plain functions with no store dependency, so connectors, servers and [multiplayer](/plugins/multiplayer) code can use them directly.

For cache-level conflict handling, see the [`cacheConflict` hook](/guide/plugin/hooks/cache#cacheconflict) and [forms](/guide/data/form#rebasing-and-conflicts-for-collaboration).

```ts
import {
  compareHLC,
  createHLCClock,
  mergeItemFields,
  mergeText,
  stringifyHLC,
} from '@rstore/core'
```

## Hybrid Logical Clock {#hlc}

An HLC timestamp is `{ physical, logical, nodeId }`: wall-clock milliseconds, a counter for events within the same millisecond, and the id of the emitting clock. Timestamps from one clock are strictly increasing, and `receive()` keeps a clock ahead of everything it has seen.

### createHLCClock() {#createHLCClock}

Creates a `HybridLogicalClock`.

- **Type** `(nodeId?: string) => HybridLogicalClock`
- **Details** `nodeId` defaults to a random id. For custom physical time, skew limit or a skew observer, construct `new HybridLogicalClock(options)` instead.

  | Option | Type | Default | Description |
  | --- | --- | --- | --- |
  | `nodeId` | `string` | random | Clock identifier, used to break ties. |
  | `physicalNow` | `() => number` | `Date.now` | Physical time source. |
  | `maxClockSkewMs` | `number` | `300000` (5 min) | Max accepted remote lead over local time. |
  | `onClockSkew` | `(info) => void` | | Called before a skew rejection is thrown. |

### clock.now() / clock.receive() {#clock}

- `now()` returns the next local timestamp.
- `receive(remote)` absorbs a remote `HLCTimestamp` and returns the next local one. Throws `HLCClockSkewError` (without changing the clock) when the remote physical time is non-finite or more than `maxClockSkewMs` ahead.

### getDefaultClock() / setDefaultClock() {#default-clock}

Get the process-wide clock used by `createFieldTimestamps()` and `touchFields()`, created lazily, or replace it, for example to share a node id.

### stringifyHLC() / parseHLC() / compareHLC() {#serialization}

- `stringifyHLC(ts)` serializes to `{physicalHex}:{logicalHex}:{nodeId}` (12 and 4 zero-padded hex digits), such as `0000000003e8:0002:server`. Strings sort lexicographically in causal order.
- `parseHLC(str)` parses it back and throws on an invalid string.
- `compareHLC(a, b)` compares physical time, then counter, then node id. Returns a negative, zero or positive number. It accepts HLC objects and `FieldTimestampValue`: a legacy wall-clock `number` (counter `0`, empty node id) or an HLC string.

## Field-level merging {#fields}

Field timestamps (`FieldTimestamps`) map a field name to the `FieldTimestampValue` of its last change.

### mergeItemFields() {#mergeItemFields}

Merges two item versions field by field. The newer timestamp wins. On equal timestamps with different values, the local value is kept and a conflict is reported.

- **Type** `(local, remote, localTimestamps, remoteTimestamps) => { merged, mergedTimestamps, conflicts }`
- **Details** A missing timestamp counts as `0`. `conflicts` entries hold `field`, both values and both timestamps.

```ts
const clock = createHLCClock('client')
const result = mergeItemFields(
  { title: 'Local', done: true },
  { title: 'Remote', done: false },
  { title: stringifyHLC(clock.now()), done: stringifyHLC(clock.now()) },
  { title: '0000000000ff:0000:server', done: '0000000000ff:0000:server' },
)
// result.merged.title === 'Local'
```

### createFieldTimestamps() / touchFields() / diffFields() {#timestamps}

- `createFieldTimestamps(data, time?)` stamps every field of an object with one timestamp (default: a new default-clock HLC).
- `touchFields(timestamps, fields, time?)` returns a copy with the given fields re-stamped.
- `diffFields(oldObj, newObj)` lists fields whose values differ, using rstore's value equality (`fieldValuesEqual`).

## Text merging {#text}

Text helpers work with `TextChange`: delete `deleteCount` characters at `index`, then insert `insertText`.

### diffText() / applyTextChanges() {#diffText}

- `diffText(source, target)` returns the changes turning `source` into `target`, using a common prefix and suffix plus an LCS diff of the middle. Very large middles fall back to one replacement change.
- `applyTextChanges(text, changes)` applies changes made against the same base.

### mergeText() {#mergeText}

Merges two concurrent edits of the same base string.

- **Type** `(base, local, remote, options?) => { merged, localChanges, remoteChanges, conflicts }`
- **Details** Non-overlapping changes are both kept. Inserts at the same index are ordered by `options.localTimestamp` / `remoteTimestamp` (HLC) so every peer produces the same result, or sorted alphabetically without timestamps. Overlapping edits are reported in `conflicts` and neither change is applied.

```ts
mergeText('Hello world', 'Hello brave world', 'Hello world!').merged
// 'Hello brave world!'
```

### rebaseTextPosition() / rebaseTextRange() {#rebase}

Move a cursor or selection through a text change, used by multiplayer to keep carets in place.

- `rebaseTextPosition(position, changes, affinity = 'right')` moves one offset. Affinity picks which side of inserted or replaced text it sticks to.
- `rebaseTextRange(previousText, nextText, range, options?)` diffs the two texts and rebases `{ start, end }`, with `startAffinity` and `endAffinity` (default `'right'`). Results are clamped to the new text.

## See also {#see-also}

- [Multiplayer](/plugins/multiplayer)
- [Forms: rebasing and conflicts](/guide/data/form#rebasing-and-conflicts-for-collaboration)
- [Plugin hooks](/guide/plugin/hooks)
