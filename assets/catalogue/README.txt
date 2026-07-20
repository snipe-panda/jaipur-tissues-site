Drop the client's catalogue PDFs into this folder.
Then open build/generate-site.js, find the CATALOGUE array, and set the
`file` value for each entry (e.g. file: "seal-king-complete-range.pdf").
Re-run: node build/generate-site.js "<path>/Website builder/site"
Rows with file:null render as a grey "COMING SOON" chip instead of a red PDF button.
