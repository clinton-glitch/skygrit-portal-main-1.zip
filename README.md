# Skygrit landing page

The Skygrit website page, built from the Figma design "Home (redesign 2)".

    npm install
    npm run dev      # work on it
    npm run build    # finished site goes into dist/

- **Links and email address:** `src/config.ts`. Privacy, terms and social links are empty until you add them.
- **Words and pictures:** one file per section in `src/sections/`.
- **Colours and text sizes:** `src/index.css`. The names match the Figma colour variables.
- **Newsletter:** the form opens an email to the team. Connect a newsletter service in `src/sections/Footer.tsx`.
