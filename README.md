# AG HORIX

_Wear the hour. Hear the moment._

The AG HORIX website: a showcase and catalogue for AG HORIX watches, DHA Phase 3, Lahore.

## Editing content

- Watches, prices, contact details and taglines: `src/components/aghorix/watches.ts`
- Delivery, exchange, warranty, courier and reviews: `src/components/aghorix/shop-content.ts`
- Watch photos (originals): `assets-src/`; transparent cut-outs used on the site: `public/cutouts/*.webp`
- Colours and fonts: `src/styles.css`
- What the client still needs to supply: `docs/client-inputs.md`

This project is connected to [Lovable](https://lovable.dev/projects/89a7d399-13ee-4cf7-a7df-69f6df87666d):
pushes to `main` sync back into the Lovable editor.

## Development

You need Node.js and npm.

```sh
npm i
npm run dev
```

`npm run build` makes a production build; `npm test` runs the tests.
