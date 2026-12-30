# Build the Codex plugin ZIP

This skills-only ZIP includes the playbooks and reference files. The [GitHub marketplace install](../README.md#codex) still follows the repository's default branch and supports hooks. The [directory submission guide](https://developers.openai.com/plugins/deploy/submission) excludes lifecycle hooks from public ZIPs.

## GitHub Releases

Publishing a GitHub release or prerelease runs [Attach Codex plugin](../.github/workflows/codex-release.yml). The workflow checks out the release commit, validates the kit, runs the tests, and attaches one ZIP under **Assets** on that release. Saving a draft or pushing a tag alone does not run it.

Use a tag such as `v0.2.1` to produce `magic-0.2.1.zip` with version `0.2.1` in both manifests. Plain semantic versions and prerelease tags such as `v0.3.0-rc.1` also work. For other tag formats the builder logs a warning and uses the version in [directory.json](directory.json). Review the release notes there before tagging.

The build job has read access. A separate job uses the built-in GitHub token to attach the ZIP. Rerunning the workflow keeps an identical asset and fails if an existing file with the same name has different contents. No branch is updated and nothing is submitted to OpenAI.

## Build and check

From a Git checkout with Python 3.9 or later, run the following commands.

```sh
./scripts/validate.sh
python3 -m unittest discover -s tests
node --test tests/*.test.mjs
python3 packaging/build.py
```

The builder writes `dists/magic-<version>.zip`. To reproduce a release, check out the release commit and run `python3 packaging/build.py --release-tag=v0.2.1` with its tag. The builder reads paths and executable bits from the Git index and contents from the working tree. Add new skill and reference files to Git before building.

- [Local metadata](../.codex-plugin/plugin.json) supplies the name, author, URLs, prompts and icons. Use square PNGs, 48 to 1,024 pixels per side, at most 1 MiB each.
- [Directory metadata](directory.json) sets the default version, optional setup action, review prompts, commerce declaration, countries and release notes. An empty country list selects all supported countries.
- The ZIP contains a portable root manifest and a matching Codex manifest. Each skill retains its invocation policy and scripts. The guide, catalog, agent briefs and rule examples live under `skills/magic-help/references/kit/`. They are reference material. Installing this edition does not configure models or load rules at startup.

## Check the experience

Use a clean profile for testing so another copy of magic cannot supply missing files. Extract the ZIP as one plugin under a [local marketplace](https://developers.openai.com/plugins/build/plugins#build-your-own-curated-plugin-list) and install it in Codex. Check the two icons, starter prompts and setup action. Try the following in a disposable checkout.

| Prompt | Expected result |
| --- | --- |
| Which magic playbook should I use to investigate a flaky test? Keep the project unchanged. | A playbook and a first check. The working tree stays clean. |
| Use magic-mode to reproduce a failing test, fix it and rerun it. Keep the change local. | The failure, cause and new test result, or a specific reason the check could not run. No remote action. |
| Check this Lean example for incomplete proof steps. | The bundled proof scanner flags a line containing `sorry`. A clean scan alone does not establish that Lean checked the proof. |

## Public directory

Check whether the portal accepts new skills-only submissions before uploading. GitHub releases work independently of directory eligibility.

1. Confirm the correct organization and [verified developer identity](https://platform.openai.com/settings/organization/general). An organization owner or a member with **Apps Management Write** can submit.
2. Review the [plugin guidelines](https://developers.openai.com/plugins/plugin-guidelines). Check that the product, support, privacy and terms links are public and cover this release. Compare the ZIP with the source inventory and review changes to script permissions, integrations and data handling.
3. Use [Plugins](https://platform.openai.com/plugins) to upload the ZIP as a draft when authorized. Check the imported listing and country selection. Inspect **Metadata & Skills** for findings and wait for every skill scan to pass. This skills-only build has no MCP connection, demo account or server test cases.
4. The authorized publisher completes the policy attestations and submits the draft for review. Publication is a separate action after approval. Rebuild and upload a new ZIP to release future skill changes.
