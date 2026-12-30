# ToDo

A list of things to be done in the future.

## Table of Contents

- [Fixes](#fixes)
- [Features](#features)
- [External Bugs](#external-bugs)

## Fixes

Existing problems in the codebase that need to be fixed.

- add testconfig.test.json to every "package" that has tests
  - update root jest to use that for typescript, relative to {configDir}?
- fix app-info.unit.ts VSCode type checking
  -
  ```
    import type fileExists from '../src/file-exists.js'
    const fileExistsSpy = jest.fn<typeof fileExists>()
  ```
  - propogate `yarn g:typecheck-tests` (make sure adding `g:typecheck` to `yarn g:lint` didn't break any places which called it without a `tsconfig.json`)
- search for any multi-lineimports like:
  `} from '../../src/graphql/resolvers/fields/impact-fields.js'`
  that do not have relative import extension
- tsc --noEmit to lint typescript files?
  - need a "second pass" for test files?
- prefix node imports with `node:`
- eliminate use of `as any` for logging mocks. Just override props like `Class['logger'].debug = debugSpy`?
- functional tests for env lib

- do subscription (i.e. `EventManager.pubsub.publish`) calls need to be `await`-ed?
- ensure test files are getting linted properly (also regular files dont seem to error on typescript errors?)
- fix occurrences for some cards to be correct
- update text on abilities to be clearer
- Medic sometimes does not show all cards that can be revived?
  - requires page refresh to fix, so must be problem with cache. Related to having lost cards from previous rounds interfering?
- show what caused avengee to leave battlefield (scorch unit or round ending)?
  - how to represent? new relationship in db or infer in front end?
  - would same approach work for other effects (like mardroeme)?
- include "to" for impact so know exactly which unit it transformed into?
- FullCard combat
  - "Any" icon/text for units that can be played on any row
  - "Modifier" icon/text for row modifiers (Commander's Horn/Mardroeme)
- improve performance when typing (long) name for deck
- remove unnecessary dependencies
- func test to validate how many times db is read when querying items (to ensure "batching" is enforced)
- refactor units tests to utilize dynamic looping instead of enumerating them explicitly
- replace instances of using arrays for unique items with Set
- override DateTime in schema to Date?
- have effect operators ("+1", "x2", etc) be enums?
- automate check in build process to ensure package.json versions incremented (and all same)?
- use INFO logging more? Like any time action successful (game created, unit played, etc)?
  - potentially use emojis to more easily parse with eye?
- remove need for classes just for log4js spying
  - have "getLogger" method
    - keeps loggers in memory by name
    - when called, returns already instantiated log4js instance if it exists, otherwise creates ones
    - new "getLogger" needs to be called within individual methods
- increase resolution of unit images
  - search for better pics
  - use AI upscaler?
- "combats" and "effects" disappear from middle of deck editor after switching factions in chrome?
- rename "undrawn" to "draw" (since its the draw pile?)
- remove @gwent-oss/graphql-schema dependency from @gwent-oss/test-e2e once filters/sorting in schema
- make e2e tests smarter about switching turns on pass so don't need to explicitly set it
- add impact verification to all standalone effect and faction e2e tests
- have node-client export class instead of function (attempted to but lost typings)
- publish node-client as npm package
- restrict/filter subscriptions to just active game?
- use single "gameUpdated" and "gameDeckUpdated" subscriptions instead of one per mutation?
- move "scopeToUser" logic in subscription-resolver to be on "fields" resolver for subscription type
- move "effectAbilities" logic in unit-resolver to be on "fields" resolver for Unit (or Effect?) type
- How to handle multiple spies in hand (e.g. decoying opponents spy into hand when already have same one in hand)? add "owner" property to GameUnit types?
- improve UX around game player info (username, score, rounds, passed)
- message to clear filters in DeckEditor when filter shows none
- shared component for card "accordion" container
- replace homemade database upgrader with third party db migration package (migrate-mongo?)
- refactor into Object-Oriented Programming (using codegen types as interfaces for classes with methods)
- Use bespoke weather effects (eg icicles for Biting Frost, haze for Impenetrable Fog, raindrops for Torrential Rain) on combat rows instead of generic red
- centralize error handling in the UI
  - single place to watch for any error and automatially re-auths and re-calls failing operations
- move all hard-coded config to GameConfig
  - PLAYER_COUNTS (or can this just be inferred from game.players size?)
  - MAX_REDRAWS
  - STARTING_HAND_SIZE
  - MAX_SPECIALS
  - min units?
- minimize size of node-client built files (node-sdk.js)
  - have it use fragments for returned objects?
  - just minimize with webpack or similar?
- split subscriptions into separate files (similar to resolvers)
- Cut down on return fragments (for mutations and subscriptions) (e.g. gameReady only needs player id, game id and status, gamesList doesn't need all details that game page does)
- potentially use `.disableConcurrency` for TestCafe fixtures?
  - `Session Expiry`? To set `SESSION_TIMEOUT_SECONDS` account setting in database. But that would slow things down considerably.
- fix scrolling for game hand/undrawn/lost when lots of cards (why do they extend past viewport?)
- use apollo data masking
  - ran into issue with returning empty objects (because some fragments not having ids ?)
- enter key does not create game in UI?
  - seems to be browser specific due to autocomplete list taking autofocus
- rename "redraw" mutation to "redrawUnit"? and "ready" to "readyGame"? Have mutation name convention by "verbNoun"? Or maybe "nounVerb"?
- remove "renderXYZ" methods in favor of functional components always?
- refactor React code to use "useMemo" (better than "useEffect"?) with targeted dependency array for things that only change with prop/state changes
  - increase performance by only performing calculations when things impacting those calcs change, and not on every re-render
  - e.g. editing name when creating deck should not re-evaluate whether deck is valid, that should only happen when units added/removed
- figure out why "deck-resolver fromArray" unit tests sometimes fail on units created dates off by a millisecond
- stop subscription reconnect attempts if auth times out
  - show login dialog?
- why does chrome/edge create 2 subscriptions when firefox only creates 1? and why did it only become a problem recently? Related to browser changes to chrome/edge which prompted this issue: https://github.com/DevExpress/testcafe/issues/8573
  - needed to add "structuredClone(payload)" to "subscription-resolver.ts" to fix and prevent modified payload objects from interefering with the additional subscription
  - test with "Avenger summoned from discard pile gets removed from it on scorch" e2e test
- Remove @map directive for ID types?
- have playUnit mutation return more than just game, but info on deck changes (e.g. handed, discarded, fielded)
- Switch DeckUnit to be same as Unit but single image instead of array
  - Have Unit interface with following implementations:
    - AvailableUnit
      - images (all possible art styles you can choose for the image)
    - DeckUnit
      - image (for chosen art style)
    - GameUnit
      - image (for chosen art style)
      - effectiveStrength (for strength after all active effects applied)
  - need to store in database as { id: ObjectId, artStyle: Number}, but "combine" them in resolver
- replace "effectiveStrength" with "score" for GameUnit
  - rename "CalculateGameEffectiveStrengths" to just "UnitScores"
  - update resource descriptions to use "score" instead of "strength"
- Replace AUTH_TIMEOUT_ID with something less "hacky" (state variable on app?)
  - update places in UI code which check user/player by ".name" and switch them to ".id"
- Have "DateTime" on resolver object map to javascript Date object?
- Make Combat a type (because of image)
- show non-deckable units when creating/editing deck (just don't let them be select-able). Will help people know what they are (like for avenger/mardroeme effects)
- If ever want to increase MAX_REDRAWS to greater than 2, need to have different unique constraint than just from/to id. Probably need an id for the redraw object itself.
- have log4js config be dynamic
  - target log level of specific classes/loggers
  - configure while running (need role/admin for that?)
    - need role/admin for that
      - if go with initialAdminPassword route, need editUser capability to change password
  - save config in database?
    - save config in memory as well to reduce database reads?
      - how to handle changes when multiple instances running?
- have setEnvVars for dynamic-env.js updates be dynamic (so don't have to enumerate/update every env var)
- move all config files (prettier, eslint, docker, jest) to `.config` directory
- look into why cookie doesn't persist with first "yarn start" but does with "yarn watch" (or "yarn start" after "yarn watch")
- dynamically set scenario name for e2e tests based on their fixture name, have it set on context
- run index analyzer during func tests?
- change artStyle to 0 based indexing?
- change game.round to 0 based indexing? especially since no longer rely on value of "0" to be before game starts (relying strickly on game status for that)
- Cache "static" (non-user-modifiable) db resources (factions, effects, leaders, units) in-memory of app to reduce db pressure?
  - add functional tests which spy on database store "read" method to ensure requests "batched" properly
- have non-gwent images (Caddy, Mongo) run as non-root
- add healthchecks to all containers
- add "title" attribute to DB upgrades to preserve in history
- Get test coverage to account for all source files (seems to only pick up files that have a unit test written for them?)
- Get unit test coverage working for .tsx files
- Introspect GraphQL queries/mutations to determine which fields to project/return from DB
- reduce docker image sizes
- how to run api and ui just from their own specific dirs? (and not need to copy the entire monorepo to the runtime image)?
- ensure docker images do not re-run "yarn build-libs" when only service files change (add --exlude flag for service dirs on "base" image?)
- have docker image get node version from .nvmrc?
- Fold [deck-filter.ts](libs/graphql-schema/src/deck-filter.ts) into normal GraphQL schema (add sort and filter fields to units query)
- had to convert [webpack.config.ts](msvs/ui/libs/client/webpack.config.ts) to be ESM because having separate `tsconfig.webpack.json` for it wouldn't work
- split builds from tests (e2e, unit/func?). Shortens builds time and allows for easier e2e re-run if flaky
  - how to "pass" images from main build to e2e job? Just save it in local docker registry, and not push it to the private one?
  - multiple checks in GitHub PR
- why does jest have delay now? new tsconfig.test.json?

## Features

New things that should be added to the codebase.

- Faction abilities
- Leader abilities
- onboarding/tutorial for users unfamiliar with Gwent
- Better game summarization (graphs?)
  - points per round
  - time per round
  - efficiency per round?
  - game duration
  - duration per player
- Limit user creation
  - activation code?
  - manual review?
- Animations of cards entering battlefield?
- allow for "undo" (opponent(s) have to approve?)
- "practice" mode
  - can choose exact hand (for self and opponent)
  - can control opponent
- "spectator" mode
  - allow anyone or select users to view game
  - hide Game Hands
- Multi-opponent games
- "War" game mode
  - like Condottiere, series of battles over territories from the Witcher map
  - change "game" references in UI/resources.json (and maybe API?) to "battle" instead
- game history improvements
  - search bar (unit name?)
  - expand/collapse all
  - filter by entrance type
  - filter by player
- games list improvements
  - progress bar for game status
  - highlight games waiting on you?
  - subscriptions for status changes?
- implement audit actions
  - status of attempt, success, failure
  - all actions so can know who does what in which order
- auto-pass after certain amount of time
- optional email for account?
  - allow account recovery if password forgotten?
  - email notifications?
- edit deck
- delete deck
- pagination
  - decks
  - games
- Present vew features/upgrade notes to user after they login after upgrade?
- help text on deck builder for effects
  - question mark next to effects on bottom
  - pops up full screen dialog with each effect icon, name and description
- ensure client and server are on same version
- error codes
- have game creation in UI have searcheable field for opponent
  - need query to get users
    - restrict to users "friends"?
  - change addGame mutation to accept ids instead of usernames
- chaos randomize script parallel game play
  - use "async" npm package to control how many get played at a time?
  - use "cli-progress"
  - use "humanize-duration" to print out how long games and overall takes?
  - keep logs for each game in map, print them to logs when game is complete? Also dump any in-progress if error

## External Bugs

Bugs found in external dependencies that have not been resolved (and require workarounds):

| Description                                                                                                                                                                                                              | Workaround                                                                                                                                                                                                                  | Issue Link                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Webpack cannot reference parent yarn workspace g:tsx script                                                                                                                                                              | Need to list duplicate `tsx` devDependency in [msvs/ui/libs/client/package.json](./msvs/ui/libs/client/package.json)                                                                                                        | https://github.com/TypeStrong/ts-loader/issues/1510 |
| Webpack cannot use typescript references in webpack.config.ts without first building references                                                                                                                          | Need to have `yarn g:tsc --build` before webpack commands in [msvs/ui/libs/client/package.json](./msvs/ui/libs/client/package.json) `build` script (and have to run `yarn g:rimraf build/src` after webpack build finishes) | https://github.com/webpack/webpack/issues/16324     |
| Nodemon not restarting on file creation                                                                                                                                                                                  | Need to run `yarn build` in [msvs/api](./msvs/api/) before running `yarn watch` for first time                                                                                                                              | https://github.com/remy/nodemon/issues/2074         |
| TestCafe not working on TypeScript files                                                                                                                                                                                 | Need to run `yarn build` on e2e TypeScript files and have TestCafe run using the compiled javascript                                                                                                                        |                                                     |
| TestCafe image not working with Yarn PnP                                                                                                                                                                                 | Need to run `yarn build-image` in [test/e2e](./test/e2e/) to build custom docker image to work with Yarn PnP.                                                                                                               | https://github.com/DevExpress/testcafe/issues/7419  |
| TestCafe throws error `ERROR Cannot prepare tests due to the following error: The fixture of 'Shows about page without logging in' test (null) is not of expected type (non-null object).` when overriding context type. | Run script `remove-context-overrides` to remove declarations for `test` and `fixture` from built javascript.                                                                                                                |                                                     |
| TestCafe memory leak if no global test.after hook defined                                                                                                                                                                | Add an empty test.after global hook to TestCafe config.                                                                                                                                                                     | https://github.com/DevExpress/testcafe/issues/8595  |
