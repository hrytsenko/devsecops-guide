# DevSecOps Guide

An opinionated guide for senior engineers who build DevSecOps in their organizations.

Published at [DevSecOps Guide](https://hrytsenko.github.io/devsecops-guide/).

## Content

```text
src/content/docs/
  index.mdx          # delivery model and its adoption
  principles/        # what every practice rests on
    devsecops.md     # how teams deliver and run software
    cloud-native.md  # what a component does so the platform can run it
  practices/         # stages of concrete steps to apply
    components.md    # from assessment to authorization
    pipelines.md     # from commit to release
    environments.md  # from isolation to recovery
    platform.md      # from offering to evolution
src/assets/diagrams/
  <diagram>.d2       # diagram specification
  <diagram>.svg      # rendered diagram
deck/
  index.md           # slides
```

## Develop

```sh
npm install
npm run guide               # run guide
npm run deck                # run deck
npm run diagrams            # render diagrams
npm run build               # build guide and deck
pre-commit install          # install hooks
pre-commit run --all-files  # run hooks
```
