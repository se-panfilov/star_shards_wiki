# Content guide

The examples in this guide use English placeholders, because the technical documentation of the repository has only English text.
Articles are Markdown files in `content/`. They are in Russian and use standard Markdown or Obsidian Flavored Markdown.

**CAUTION: Everything in this repository is public, also drafts, comments, deleted files, and Git history. Never copy manuscripts, private notes, or unpublished lore here.**

## Directories

| Directory     | Content                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `characters/` | Characters.                                                                                      |
| `locations/`  | Countries and places. The cities of one country are in its subdirectory, for example `elmaren/`. |
| `magic/`      | Spells and magic.                                                                                |
| `books/`      | Books.                                                                                           |
| `media/`      | Images, maps, and sound.                                                                         |

Directory names are short English words, because they are part of the page address. The `index.md` of a directory gives its Russian title and introduction.

## Open the wiki in Obsidian

1. In Obsidian, select **Open folder as vault**.
2. Select the `content` directory of this repository. Do not select the repository root.
3. Edit the articles. Run `npm run dev` from the repository root to see the site.

Git contains only `content/.obsidian/app.json`. It makes Obsidian write short wikilinks, update links after a rename, and put new attachments in `media/`.
Git ignores all other Obsidian files. The published site contains no Obsidian files.
Do not make a symbolic link from this directory to a private vault, or from a private vault to this directory.

## Create an article

1. Create a file in the correct directory. The file name is the Russian title of the article, for example `Article name.md`.
2. Make sure that no other article has this name. Links use only the file name. `npm run check:site` reports duplicates.
3. Write the frontmatter and the text:

   ```md
   ---
   title: Article name
   description: One sentence about the article.
   tags:
     - category/subcategory
   aliases:
     - Other name
   ---

   **Article name** is the first sentence.

   ## Heading
   ```

| Property      | Necessary | Use                                                                            |
| ------------- | --------- | ------------------------------------------------------------------------------ |
| `title`       | Yes       | Page title. The article does not repeat it as a `#` heading. Start with `##`.  |
| `description` | Yes       | One sentence for search engines and link previews.                             |
| `tags`        | No        | Categories. Use `/` for levels.                                                |
| `aliases`     | No        | Other names. Each alias also becomes an address that redirects to the article. |

Do not write a fact that the author did not confirm. If a fact is missing, leave the section without it.
Do not use the characters `#`, `^`, `[`, `]`, `|`, `/`, `\`, `:`, `?`, `*`, `"`, `<`, and `>` in a file name.
A rename changes the public address. After publication, add the old name to `aliases`.

### Demonstration articles

Invented articles have the demonstration tag, as in the existing test articles, and a visible warning at the start. Delete them, and the links to them, when real articles replace them.

## Links

| Purpose                    | Text                                            |
| -------------------------- | ----------------------------------------------- |
| Link to an article         | `[[Article name]]`                              |
| Link with a different text | `[[Article name\|other text]]`                  |
| Link to a heading          | `[[Article name#Heading]]`                      |
| Link to a section page     | `[[characters/index\|other text]]`              |
| Standard Markdown link     | `[other text](<../characters/Article name.md>)` |

Write `|` without a backslash. The backslash is necessary only inside a Markdown table.
A section page needs its path, because each section has an `index.md`.
A link to an article that does not exist is an error of `npm run check:site`.

## Images and other media

1. Use only your own material, or material with a verified license.
2. Give the file a unique English name with hyphens, for example `kerry-portrait.webp`.
3. Prefer WebP for images and MP3 for sound. Keep an image below approximately 300 KB, because Git keeps all versions.
4. Remove metadata, for example the location in a photograph.
5. Put the file in `content/media/`.
6. Add its path to `binaryAssetAllowlist` in [config.mjs](../scripts/ci/config.mjs). This entry records that a person approved the file.
7. Add a row to [the media list](MEDIA.md).

| Purpose                       | Text                                                 |
| ----------------------------- | ---------------------------------------------------- |
| Image                         | `![[kerry-portrait.webp]]`                           |
| Image with description, width | `![[kerry-portrait.webp\|Image description\|480]]`   |
| Standard Markdown image       | `![Image description](../media/kerry-portrait.webp)` |
| Sound or video                | `![[firefly-chime.mp3]]`                             |

Write a description for each image. Screen readers and search engines use it.

## Tags and callouts

Before you add a tag, look at the existing tags in the Obsidian tag list or on the `/tags/` page of the site. Use the existing spelling.
There are tags for characters, places, magic, and books, and one tag for demonstration articles. Use a level for a type, such as a city or a spell type.

A callout is a quotation with a type, for example `> [!note] Title`. Each subsequent line also starts with `>`.
Avoid raw HTML and Obsidian plugins such as Dataview, because the site or a different editor cannot show them.

## Public and private notes

Keep private notes in a different vault, outside this repository. Copy only text that is ready for all readers.
Git and the build ignore a `private/` directory, but this is only a safety net. A build setting such as `draft: true` hides a page from the site, not from the repository.

If you push private text by mistake, a new commit that deletes it is not sufficient. The text stays in the history, and other persons can have copies.

## Publish

1. Run `npm run check`.
2. Create a branch, for example `docs/kerry_biography`. Commit the articles and push the branch.
3. Open a pull request to `main`. The checks build the site, but they do not publish it.
4. Merge the pull request after the checks pass. The Pages workflow then publishes the site in some minutes.

See [GitHub Actions](GITHUB_ACTIONS.md) for the checks, the publication, and a return to an earlier version.

## Manual test in Obsidian

The site build tests the links and embeds in Quartz. It does not test Obsidian. Do these steps on macOS after a change to the vault settings:

1. Open `content` as a vault. Make sure that Obsidian shows no error.
2. Open the articles in `books/`. Click the links to characters, and to their headings.
3. Open the country article in `locations/` and the spell articles in `magic/`. Make sure that the images are visible and the sound plays.
4. Create a note, type `[[`, and select an article. The link must contain only the file name.
5. Rename the note, and make sure that Obsidian updates a link to it. Then delete the note.
6. Paste an image into a note. The file must appear in `media/`. Then delete it.
7. Run `git status`. It must show no files from `.obsidian/` except a changed `app.json`.
