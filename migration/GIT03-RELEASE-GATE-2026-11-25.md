# GIT03 — Direct GitHub → Vercel preview release gate (25.11.2026)

Same private repo randuxnet-coder/astral-fusion2. and existing Vercel project prj_etg2FUOQ10rqrcvrD6HJ5QNpWHM3, team randuxnet-4977. User connected GitHub in Vercel dashboard; get_git_deployment_context confirmed link. Production alias remains astral-fusion2-alfa.vercel.app, deployment dpl_5tf3VfQz3YJL8z6vFiJYD8D1AqWv READY. Do not promote or change production branch without explicit acceptance.

- main: workflow/control files only. Not deployable production source.
- development: source baseline 25c290b88e9604503a194635b6482e184ea172c0.
- experiments/*: candidates, not publishable automatically.
- release/preview: approved test commit only; currently def7d39c63c22d44ce36d84e1bf79bdc66e5f07a, verified browser run 45633973114, workflow head d37bcb97b9bd69b5c0b26fd3a4d15396819f6c46.
- migration/git01: reports only.

Vercel Ignored Build Step project setting now:
```sh
if [ "$VERCEL_ENV" = preview ] && [ "$VERCEL_GIT_COMMIT_REF" = release/preview ] && [ "$VERCEL_GIT_COMMIT_SHA" = def7d39c63c22d44ce36d84e1bf79bdc66e5f07a ]; then exit 1; else exit 0; fi
```
Exit 1 allows build, exit 0 blocks it. Fail closed for unset environment/ref/hash, wrong SHA, non-preview environment, all other branches. This is build gating, not a branch protection/security boundary or production promotion policy. No new credentials. Existing Vercel/GitHub OAuth link used. Vercel project get response omits command setting; actual build log confirms it executed. Explicitly update allowed SHA only after exact candidate CI result (and verify workflow checkout ref), update release/preview only to that approved commit (normal fast-forward; never overwrite divergent history without review), then trigger preview with gitSource type github, repoId 1471679068, ref release/preview, SHA pinned; target omitted = preview. If automatic push already created a matching deployment, inspect it instead of duplicating it. Only share test link as working after READY + HTTP content verification. Production alias re-check after any release. This is deliberately controlled approval, not unattended continuous deployment. Future promotion separate with production acceptance and proper deployable production branch, not main.

Direct Git source test dpl_GD65PDKrNpYXHfQUmCwNLQBkr7LA cloned experiments/ui03b1-storage-start def7d39 successfully, canceled as intended with old exit 0 setting. New direct Git approved preview dpl_81n1Ndk5i5rLrdJDjv9W24S2FKMx, URL https://astral-fusion2-alfa-qv2smq5zt-randuxnet-4977.vercel.app/liitutaulu/?view=3d&sharkTest=1&placeTest=1&uiTest=1, verified log cloned release/preview def7d39 and passed new gate, build in progress at documentation time. Negative branch test dpl_Dqb8DY5qjhCkqXtHwrJNtNrLmxcV queued; same exact hash, wrong branch, expected CANCELED. Read back both actual statuses. Earlier source-upload UI03b1 preview dpl_HVYJzN4BBwRsNG53NaNkBgoX1MqZ READY. UI03b1 browser verification passed but Galaxy A16, remaining menu groups, CAM01, ANIM01 still open. No main/production source changes or promotion performed.

Local shell gate matrix: 60/60 combinations passed (4 environment values × 5 branch values × 3 SHA values); one allowed, 59 blocked. Existing source-upload UI03b1 preview HTTP 200 verified, expected embedded storage and quick-bar scripts present. This is the fallback while the new Git-linked preview is building.

## Hyväksyntä 25.11.2026
GIT03 VALMIS — käyttäjä hyväksyi integraation. Suora GitHub-haku ja rakennus hyväksytty: dpl_81n1Ndk5i5rLrdJDjv9W24S2FKMx READY. Väärän haaran julkaisu dpl_Dqb8DY5qjhCkqXtHwrJNtNrLmxcV CANCELED (Ignored Build Step exit 0, varmistettu lokista). Main-haaran automaattinen julkaisu dpl_2jNYQCNcSmeR6B1pGe4a5xxQUcGX CANCELED. Tuotanto edelleen dpl_5tf3VfQz3YJL8z6vFiJYD8D1AqWv READY. Hyväksytyn seuraavan version ANALYTICS01 commit 1cac9764121e8cc4da5619f966f838bb8bbcf852 siirretty release/preview-haaraan ja SHA-portti päivitetty; dpl_4u5hMVUeWYkVswCXg3q7en1CNfFb rakentuu suoraan GitHubista. Julkaisuportti säilyy; tuotannon automaattinen julkaisu ei kuulu tähän hyväksyntään. Jatko UI03-valikot -> CAM01-yhteislento -> ANIM01-nivelmoottori. Analyticsin live-keräys ja tuotantoon vienti vielä avoinna. 
