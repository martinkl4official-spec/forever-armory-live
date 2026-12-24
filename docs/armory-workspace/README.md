# Shared Armory workspace

The authenticated app uses the same horizontal desktop navigation, phone dock, emblem, gold selected states, and charcoal framing as Home. Page artwork comes from the existing Armory, Archive, Hearth, and Learning Room assets.

- **Heroes and Compare** use a shared illustrated masthead and a wider desktop workspace. Roster controls, static official portraits, item inspection, and comparison keep their existing behavior.
- **Intelligence** pairs its illustrated header with the grouped tool index on desktop and a native chooser on phones. Tool detail remains in a single working surface.
- **Social** puts the Player ID, Friends and Invitations navigation, and primary actions in the same visual system as Home.
- **Learning Room and Map Table** keep their original room artwork and the map entrance painted over the scene. The Map Table remains full-screen inside the app shell.
- **Settings** uses the same framing around the category rail and preference groups. The light theme retains its parchment palette.

## Browser previews

Screenshots use isolated accounts. The sample Hero has no official portrait URL, so Heroes displays its portrait fallback.

| Screen | Phone | Desktop |
| --- | --- | --- |
| Home | [390 px](home-390.jpg) | [1440 px](home-1440.jpg) |
| Heroes | [390 px](heroes-390.jpg) | [1440 px](heroes-1440.jpg) |
| Intelligence | [390 px](intelligence-390.jpg) | [1440 px](intelligence-1440.jpg) |
| Social | [390 px](social-390.jpg) | [1440 px](social-1440.jpg) |
| Learning Room | [390 px](learning-390.jpg) | [1440 px](learning-1440.jpg) |
| Settings | [390 px](settings-390.jpg) | [1440 px](settings-1440.jpg) |
| Compare | [390 px](compare-390.jpg) | [1440 px](compare-1440.jpg) |
| Map Table | [390 px](map-390.jpg) | [1440 px](map-1440.jpg) |

## Verification

TypeScript, 214 tests across 43 files, and the local production build passed. Chrome and WebKit visited nine routes at 320, 390, 768, 1024, and 1440 px. Phone and desktop interaction checks exercised roster selection, item inspection, talent allocation, Social requests and invites, settings persistence, and Map Table notes after reload. These checks used isolated fixture data.
