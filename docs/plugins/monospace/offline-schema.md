# Offline Schema Generation {#offline-schema}

> Prerequisite: [Monospace connector](/plugins/monospace/).

Generation needs both the OpenAPI document and a schema metadata snapshot. Provide both as local files to generate without reaching the workspace, for example in CI.

```ts
rstoreMonospace({
  url: 'https://your-monospace-instance.com',
  workspace: 'your-workspace',
  input: './openapi.json',
  metadataInput: './schema-metadata.json',
})
```

`url` and `workspace` are still needed for the runtime client. If only one of `input` / `metadataInput` is set, the other source is loaded remotely, which requires `url` and `workspace` (and `schemaApiKey`). With the Vite plugin, local files are watched and the virtual modules regenerate when they change. Remote schemas load once per build: restart the dev server after changing collections in Monospace.

## Create the snapshot files {#create-snapshot}

`loadRemoteOpenApiDocument` and `loadRemoteSchemaMetadata` from `@rstore/monospace/schema` return both sources ready to be written to disk:

```ts [scripts/monospace-snapshot.ts]
import { writeFile } from 'node:fs/promises'
import { loadRemoteOpenApiDocument, loadRemoteSchemaMetadata } from '@rstore/monospace/schema'

const options = {
  url: 'https://your-monospace-instance.com',
  workspace: 'your-workspace',
  schemaApiKey: process.env.MONOSPACE_API_KEY,
}

await writeFile('openapi.json', JSON.stringify(await loadRemoteOpenApiDocument(options), null, 2))
await writeFile('schema-metadata.json', JSON.stringify(await loadRemoteSchemaMetadata(options), null, 2))
```

## Snapshot shape {#snapshot-shape}

The metadata snapshot is a JSON object keyed by Monospace schema meta collection name, holding flat item arrays:

```json [schema-metadata.json]
{
  "MonospaceCollection": [{ "id": "…", "apiName": "Todos" }],
  "MonospacePrimitiveField": [{ "id": "…", "apiName": "author_id", "collectionId": "…" }],
  "MonospaceSingleRelationField": [{ "id": "…", "apiName": "author", "collectionId": "…", "oppositeCollectionId": "…", "isList": false, "isNullable": true, "constraintId": "…", "oppositeRelationFieldId": "…" }],
  "MonospaceSingleConstraintField": [{ "constraintId": "…", "constrainedFieldId": "…", "referencedFieldId": "…", "order": 0 }],
  "MonospaceIndex": [{ "id": "…", "kind": "primary", "collectionId": "…" }],
  "MonospaceIndexField": [{ "indexId": "…", "fieldId": "…", "order": 0 }]
}
```

System collections (`MonospaceSystemUser`, …) are also listed and ignored unless the OpenAPI document exposes them.

## See also {#see-also}

- [Monospace connector](/plugins/monospace/)
- [Nuxt + Monospace](/plugins/nuxt-monospace) and [Vite + Monospace](/plugins/vite-monospace)
