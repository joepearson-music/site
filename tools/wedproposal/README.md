# Wedding performance agreements

The unlisted Backstage page at `/backstage/wedproposal` is accessible to anyone with its URL.
Netlify serves the document directly. React Router supplies a fallback for client navigation.
All drafts and settings stay in the current browser. The builder generates a PDF locally.
The app does not collect signatures or payments. Complete blank fields before signing.

Contract terms are in `src/agreement.js`. The fee model in `src/model.js` applies a $5,000 cap before calculating the 40% deposit.
Older drafts retain rates and event details. The deposit is recalculated. Previous personal notes stay out of the contract.
Both the review and PDF use the same contract terms. Long selections or instructions go in Schedule A.

From the site root run `node --test tools/wedproposal/model.test.mjs` and
`node tools/wedproposal/build.mjs public` for local development.
The production postbuild generates the self-contained HTML under build.

The on-screen photo is from [Unsplash](https://images.unsplash.com/photo-1519741497674-611481863552?w=1200&q=85).
DM Sans and Libre Caslon Text are distributed by Fontsource under the SIL Open Font License.
