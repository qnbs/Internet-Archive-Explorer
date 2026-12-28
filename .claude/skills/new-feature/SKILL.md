---
name: new-feature
description: Checklist of every file to touch when adding a new feature, view or hub to Internet Archive Explorer (page, components, store, hook, locales, navigation, test).
---

Every new feature requires all of:

1. `pages/NewFeatureView.tsx`
2. `components/newfeature/` for sub-components (see `components/ui/` for primitives)
3. `store/newfeature.ts` for Jotai atoms (export from `store/index.ts`)
4. `hooks/useNewFeature.ts`
5. `locales/en/newFeature.json` + `locales/de/newFeature.json` (both required)
6. Register namespace in `store/i18n.ts` → `NAMESPACES`
7. Navigation in `components/navigation/areas.ts` (all menus read from it)
8. View case in `App.tsx`
9. Test stub in `tests/e2e/`
