# Flowbite UI map for Calculator V2

Calculator V2 keeps Tailwind CSS as the rendering foundation and adopts Flowbite Community component patterns as the UI design system. Flowbite 4.x is compatible with Tailwind CSS v4.

## Component mapping

| Calculator V2 area | Flowbite pattern |
| --- | --- |
| Text/number inputs | Input field |
| Selects | Select |
| Text areas | Textarea |
| Boolean settings | Checkbox / Toggle |
| Module & paper availability | List group + checkbox; horizontal on wide screens |
| Config section navigation | Pills / tabs |
| Add/save actions | Primary/default buttons |
| Destructive actions | Danger button |
| Draft/published/saved states | Badges |
| Paper & price matrices | Tables |
| Suppliers/material offers | Cards + form grid |
| Alerts | Alert / toast pattern |
| Modal dialogs | Modal pattern |
| Search | Search input |

## Rules

0. Exception: the administration views (`.admin-view` — configuration, versions, backups, update, system) are styled only by `assets/admin.css`. Rules generated into `assets/ui.css` exclude `.admin-view`; do not add Tailwind utilities or overrides for these views elsewhere.
0a. Since 2.8.0 utilities are no longer added at runtime. Semantic classes get their utilities from `frontend/ui-map.php`, compiled into `assets/ui.css` by `php tools/build-ui-css.php`. Rule 2 below now means: change the map, not the markup.

1. Do not create a new visual button, input, checkbox, badge, list-group, card, table, or alert style when a Flowbite pattern already exists.
2. Existing semantic classes remain only as JavaScript hooks. Visual appearance is expressed with Tailwind utilities.
3. Brand accent may override Flowbite's default blue via Calculator V2 accent variables; spacing, radii, states, and hierarchy follow the Flowbite pattern.
4. Flowbite JavaScript is not required for static primitives. Add the local Flowbite JS bundle only when we migrate interactive components such as dropdowns, accordions, tooltips, drawers, or modals that benefit from it.
5. Dark-mode variants must be included for every new component.

## Migration order

1. Administration configuration forms and tables.
2. Copy templates.
3. System / backups / updates / versions.
4. Calculator forms.
5. Result presentation and secondary interactions.
