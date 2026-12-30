# Wedding proposal builder

The Backstage link opens a standalone document at `/backstage/wedproposal`.
Netlify serves it directly. React Router provides an iframe fallback for client-side navigation.
Anyone with the URL can use it. Drafts, settings and PDF generation stay in that browser.
No booking or payment is processed.

From the site root, run `node --test tools/wedproposal/model.test.mjs` for pricing tests.
Use `node tools/wedproposal/build.mjs public` to regenerate the development page after edits.
The production postbuild generates the self-contained HTML under build.

The photo is from [Unsplash](https://images.unsplash.com/photo-1519741497674-611481863552?w=1200&q=85).
DM Sans and Libre Caslon Text are distributed by Fontsource under the SIL Open Font License.
