---
title: Pipelines
description: Move each change along one automated path to production.
sidebar:
  order: 2
---

Move each change along one automated path to production.

A pipeline takes each change that a team proposes, merges it into the main branch, builds it into a verified package, deploys that package to each environment, promotes it from one environment to the next, and releases its functionality to users (see [NIST SP 800-204D]).
Every component goes through the same stages, so the same controls apply to every change, whether a person or an agent made it.

| Stage               | Description                                                       |
| ------------------- | ----------------------------------------------------------------- |
| [Merge](#merge)     | Decide how changes enter the main branch.                         |
| [Build](#build)     | Turn each change into the package that every environment runs.    |
| [Deploy](#deploy)   | Provision each environment and run what its repositories declare. |
| [Promote](#promote) | Move each verified package through environments to production.    |
| [Release](#release) | Expose the functionality of each new version to users.            |

The principles apply to the pipelines themselves:

- [Everything as code]: pipelines and their templates are manifests that change only through review, and the cluster runs them as the main branch declares.
- [Shift left]: people and agents run the same checks as the pipeline before they push, so they see its verdict first.
- [Zero trust]: each pipeline task runs unprivileged under its own service account, with short-lived credentials where possible.
- [Closed loop]: each team measures the throughput and stability of its delivery, and fixes its pipelines where delivery slows down or breaks.

## Foundations

### Identities

People and agents prove their identities through [OpenID Connect] with the organization's identity provider, and [Tekton] tasks with their service accounts, to get short-lived credentials.
[Gitsign], [Cosign], and the [Tekton] chains controller sign with certificates for those identities from the organization's [Sigstore] instance.
Every person, agent, and task signs each commit it makes with [Gitsign], and a check verifies each commit in a pull request against the identity of its author.
Each image comes from one of two pipelines: a pipeline builds it from its source repository and the [Tekton] chains controller signs it, or the platform team's import pipeline verifies a third-party image and signs it with [Cosign].
The public [Sigstore] instance is faster to start with, but records the identity of every signer in a public transparency log.

### Findings

Every check on a pull request is required, and each scanner reports its findings in [SARIF].
The rulesets of the checks decide which findings block a pull request or an image, and how long each finding can stay accepted (see [NIST SSDF]).
The team that owns the repository a finding comes from fixes it, or accepts it there when it can't, such as when a third-party component has no fix yet.
Only the platform team accepts admission findings, as [Kyverno] policy exceptions.
Each acceptance records a reason, an owner, and a date, and an acceptance of a vulnerability that doesn't affect the component is an [OpenVEX] statement.
Every check, including the image scan and the daily rescan, skips an accepted finding until it's older than its ruleset allows.
Ignoring findings in each tool's own configuration is faster to start with, but leaves them without owners or time limits.

### Repositories

Each team declares the resources of its pipelines and its part of every environment in its environment repository: pipeline resources and infrastructure as [Crossplane] composite resources, components in [Kustomize] overlays, and feature flags in [flagd] definitions.
The platform team declares the shared parts, such as clusters, [Kyverno] admission policies, and [Crossplane] packages, in its own environment repository, and keeps in a shared repository the pipeline templates, compositions, agent skills, rulesets of every check, and the list of third-party images to import.
Declaring environments in each component's repository is faster to start with, but every promotion then lands in the code's history and triggers its pipelines.

### Clusters

Pipelines and environments run on the organization's [Kubernetes] clusters, under the platform team's control: [Tekton] runs the tasks and checks of pipelines, [Argo CD] syncs both from their repositories (see [OpenGitOps]), [Crossplane] provisions their resources, and [Argo Rollouts] releases new versions in environments.
A hosted CI service is faster to start with and offers many ready-made steps, but gives less control as delivery grows.

## Merge

The merge stage decides how changes enter the main branch.

It applies [Shift left] and [Zero trust] and relies on [Explicit interface]: each change is checked where it's made, tested against the interfaces it uses, reviewed by someone else, and traced to its author.

### Control changes

Merge small changes into the main branch at least daily, and keep unfinished functionality behind feature flags.
Run in [pre-commit] hooks every check that analyzes changes in the pipeline, with the same rulesets.
Protect the main branch: require a pull request and the required pipeline checks, and block direct and force pushes.
Require an approval from a person or an agent other than the author on every pull request except those that promote an image to an environment.
Assign reviewers by path in a code owners file, and require a person from the owning team to approve changes to sensitive paths, such as pipeline templates, policies, compositions, composite resources, and accepted findings.
Pin dependencies in lock files, base images by digest, and [Tekton] tasks and tools by version, and open update pull requests for each of them with [Renovate].

### Analyze changes

Scan each change for credentials with [Gitleaks].
Run static analysis on source code with [Semgrep], scan dependencies with [Grype], and lint Dockerfiles with [Hadolint].
Render with the [Crossplane] CLI the resources that each changed composite resource or composition composes, and post them as a pull request comment.
Validate [Kubernetes] manifests, including the rendered resources, with the [Kyverno] CLI against the environments' admission policies.
Review each change with an agent that loads instructions from the [AGENTS.md] files of the main branch and [Agent Skills] from the shared repository, and post its findings as pull request comments.

### Test changes

Build each change and run its tests.
Define what each consumer expects from the components it calls as [Pact] contracts in its tests, and publish them from each change to the [Pact] broker.
Verify each provider change against the contracts from its consumers' main branches and from every version deployed in an environment, and publish the results to the [Pact] broker.
Verify the provider's main branch against each changed contract from a [Pact] broker webhook, and block the consumer's change until the verification passes.

## Build

The build stage turns each change into the package that every environment runs.

It applies [Zero trust] and relies on [Portable package]: every later stage verifies the package rather than trusting it (see [NIST SP 800-190]), and the pipeline builds it once for every environment.

### Import images

Import each third-party image, such as a base image or a platform component, by digest through a [Harbor] proxy cache, in a pipeline of the platform team that verifies its publisher's signature with [Cosign] where the publisher signs it.
Generate an SBOM of each imported image with [Syft] in [SPDX] format, and scan it with [Grype] before pushing the image.
Attest each imported image's SBOM and sign the image with [Cosign].

### Build images

Build each merged change to a component into an [OCI] image with [Buildah] from an imported [Distroless] base image pinned by digest, in an unprivileged task from the platform team's templates.
Build each merged change to the platform team's compositions into an [OCI] image of a [Crossplane] package with the [Crossplane] CLI, in an unprivileged task from the same templates.
Generate an SBOM of each image with [Syft] in [SPDX] format, and scan it with [Grype] before pushing the image.
Attest each image's SBOM with [Cosign] in another task from those templates, with its own service account.
Sign each image and attest its [SLSA] provenance in [in-toto] format with the [Tekton] chains controller.

### Store images

Store each imported image with its signatures and SBOM in a [Harbor] project of the platform team, and pull it in builds and clusters only from there.
Store each image of a component or of the platform team's compositions with its signatures, SBOM, and provenance in the [Harbor] project of that component or of the compositions.
Grant push access to each such project only to the pipeline that builds its images, and pull access only to the clusters that use them and to the tasks that verify or rescan them, through [Harbor] robot accounts.
Rescan daily with [Grype] the SBOM of each image that an environment repository declares, and for each new finding that the shared rulesets block, open an issue in the repository that the image comes from.

## Deploy

The deploy stage provisions each environment and runs what its repositories declare.

It applies [Everything as code] and [Zero trust] and relies on [External configuration]: each environment reconciles with the state that its repositories declare, admits only signed images, and gives every component its own configuration and credentials.

### Reconcile infrastructure

Install the platform team's compositions as [Crossplane] packages in the pipeline clusters and in each environment, together with the providers and functions that they use, each pinned by digest.
Declare the infrastructure of each component in each environment, such as its databases and buckets, as [Crossplane] composite resources, and sync them with [Argo CD].
Reconcile the resources that they compose with [Crossplane] in each environment's own clusters, under credentials for that environment's cloud accounts only.
Sync each component's pipeline resources and each environment's clusters with [Argo CD] the same way, and reconcile them with [Crossplane] in the pipeline clusters.

### Reconcile environments

Declare each component's image digest and environment-specific configuration for each environment in a [Kustomize] overlay, and sync the overlays and [flagd] definitions with [Argo CD] with automated pruning and self-healing.
Restrict each team's [Argo CD] project to the team's own namespaces and deny it the managed resources of [Crossplane] providers, and allow cluster-scoped resources and [Kyverno] policy exceptions only in the platform team's project.
Sync secrets into each environment from the organization's secret store with [ESO], and keep them out of every environment repository.
Enforce the platform team's admission policies in each environment with [Kyverno].
Admit only images from the organization's [Harbor] that are referenced by digest, attested with an SBOM, and signed either by the [Tekton] chains controller, with [SLSA] provenance that names their source repository, or by the platform team's import pipeline.

## Promote

The promote stage moves each verified package through environments to production.

It applies [Zero trust] and [Closed loop] and relies on [Portable package] and [Explicit interface]: the same image moves from one environment to the next only through verified promotions, a component's image enters each only when it's compatible with every component deployed there, and a failed rollout returns to the image that the environment ran before.

### Promote images

Promote each image from a task in the platform team's templates that opens a pull request with its digest in an environment's overlay when the [Pact] broker confirms that it's compatible with every component deployed there.
Promote it to the first environment after it's signed and attested, and to each next environment after it rolls out and passes smoke tests with [Playwright] in the current one and, in pre-production, a dynamic scan with [ZAP].
Promote each imported image and each [Crossplane] package that an environment runs the same way, without the [Pact] broker check.
Record in the [Pact] broker each version that runs in an environment, from the task that runs its smoke tests there, before they start.
Roll back an image from the promotion task, as a promotion of the digest that the environment ran before, when its rollout or smoke tests fail, or when its owning team asks.

### Verify promotions

Verify on each pull request to an environment repository that only promotion commits set or update image digests, that a promotion task signed each of them with [Gitsign], and that they change nothing else.
Verify that each new digest is one that the previous environment runs or that this environment ran before.
In the first environment, verify instead with [Cosign] that the [Tekton] chains controller signed it with [SLSA] provenance naming the main branch of its source repository, or that the platform team's import pipeline signed it.
Merge each promotion automatically without an approval when its required checks pass, in every environment including production.

## Release

The release stage exposes the functionality of each new version to users.

It applies [Closed loop] and relies on [External state] and [Built-in telemetry]: each new version runs beside the stable one on the same state, signals that every component emits the same way decide whether a rollout continues or rolls back, and delivery metrics return to the team that owns each component.

### Flag features

Ship new functionality turned off behind feature flags that the component reads through [OpenFeature].
Define each flag and its targeting rules, and serve them with [flagd].
Turn each flag on for selected users by changing its targeting rules, compare the metrics of its variants in [Prometheus], and then turn it on for every user.
Remove each flag from the code and from the environment repository once its functionality reaches every user.

### Release canaries

Release each new version as a canary with [Argo Rollouts], and shift traffic to it from users and from other components through [Istio].
Keep each database schema change compatible with the stable version, and ship it in an earlier version than the code that depends on it.
Define the success criteria of each canary increment as [Prometheus] queries in an [Argo Rollouts] analysis template that compare the canary with the stable version.
Send the result of each rollout to the team that owns the component through [Argo Rollouts] notifications.

### Measure delivery

Collect the metrics of [Tekton] pipeline runs, [Argo CD] syncs, and [Argo Rollouts] canaries into [Prometheus], labeled by component and environment.
Track the [DORA] metrics of each team in [Prometheus]: how often it deploys to production, how long its changes take to reach production, how often its deployments fail in production, and how long it takes to recover from a failed deployment.
Alert the owning team through [Prometheus] alerting rules when its pipeline runs fail or slow down.

## References

Frameworks:

- [NIST SSDF][]: secure software development.
- [NIST SP 800-190][]: container security.
- [NIST SP 800-204D][]: supply chain security.
- [SLSA][]: build integrity and provenance.
- [OpenGitOps][]: GitOps.
- [DORA][]: delivery performance.

Standards:

- [OpenID Connect][]: federated identity.
- [OCI][]: container images and registries.
- [SPDX][]: SBOMs.
- [in-toto][]: supply chain attestations.
- [SARIF][]: analysis findings.
- [OpenVEX][]: vulnerability statements.
- [OpenFeature][]: feature flags.
- [AGENTS.md][]: agent instructions.
- [Agent Skills][]: agent skills.

Code tools:

- [pre-commit][]: commit hook framework.
- [Gitleaks][]: credential scanner.
- [Semgrep][]: static analysis tool.
- [Renovate][]: dependency update bot.
- [Gitsign][]: commit signing tool.
- [Pact][]: contract testing tool.

Image tools:

- [Hadolint][]: Dockerfile linter.
- [Distroless][]: minimal base images.
- [Buildah][]: rootless image builder.
- [Grype][]: vulnerability scanner.
- [Syft][]: SBOM generator.
- [Cosign][]: image signing tool.

Platform tools:

- [Crossplane][]: infrastructure control plane.
- [Harbor][]: image registry.

Pipeline tools:

- [Tekton][]: pipeline engine.
- [Sigstore][]: keyless signing toolkit.
- [Argo CD][]: GitOps controller.
- [Argo Rollouts][]: delivery controller.
- [Kustomize][]: configuration overlay tool.
- [Playwright][]: smoke testing tool.
- [ZAP][]: dynamic application scanner.

Environment tools:

- [Kubernetes][]: orchestration platform.
- [Istio][]: service mesh.
- [Kyverno][]: policy engine.
- [ESO][]: secret sync controller.
- [flagd][]: feature flag service.

Telemetry tools:

- [Prometheus][]: metrics store.

[Closed loop]: ../../principles/devsecops/#closed-loop
[Everything as code]: ../../principles/devsecops/#everything-as-code
[Shift left]: ../../principles/devsecops/#shift-left
[Zero trust]: ../../principles/devsecops/#zero-trust
[Portable package]: ../../principles/cloud-native/#portable-package
[External configuration]: ../../principles/cloud-native/#external-configuration
[Explicit interface]: ../../principles/cloud-native/#explicit-interface
[External state]: ../../principles/cloud-native/#external-state
[Built-in telemetry]: ../../principles/cloud-native/#built-in-telemetry

[NIST SSDF]: https://csrc.nist.gov/pubs/sp/800/218/final
[NIST SP 800-190]: https://csrc.nist.gov/pubs/sp/800/190/final
[NIST SP 800-204D]: https://csrc.nist.gov/pubs/sp/800/204/d/final
[SLSA]: https://slsa.dev/
[OpenGitOps]: https://opengitops.dev/
[DORA]: https://dora.dev/

[OpenID Connect]: https://openid.net/
[OCI]: https://opencontainers.org/
[SPDX]: https://spdx.dev/
[in-toto]: https://in-toto.io/
[SARIF]: https://docs.oasis-open.org/sarif/sarif/v2.1.0/sarif-v2.1.0.html
[OpenVEX]: https://openvex.dev/
[OpenFeature]: https://openfeature.dev/
[AGENTS.md]: https://agents.md/
[Agent Skills]: https://agentskills.io/

[pre-commit]: https://pre-commit.com/
[Gitleaks]: https://github.com/gitleaks/gitleaks
[Semgrep]: https://github.com/semgrep/semgrep
[Renovate]: https://github.com/renovatebot/renovate
[Gitsign]: https://github.com/sigstore/gitsign
[Pact]: https://docs.pact.io/

[Hadolint]: https://github.com/hadolint/hadolint
[Distroless]: https://github.com/GoogleContainerTools/distroless
[Buildah]: https://buildah.io/
[Grype]: https://github.com/anchore/grype
[Syft]: https://github.com/anchore/syft
[Cosign]: https://github.com/sigstore/cosign

[Crossplane]: https://www.crossplane.io/
[Harbor]: https://goharbor.io/

[Tekton]: https://tekton.dev/
[Sigstore]: https://www.sigstore.dev/
[Argo CD]: https://argo-cd.readthedocs.io/
[Argo Rollouts]: https://argo-rollouts.readthedocs.io/
[Kustomize]: https://kustomize.io/
[Playwright]: https://playwright.dev/
[ZAP]: https://www.zaproxy.org/

[Kubernetes]: https://kubernetes.io/
[Istio]: https://istio.io/
[Kyverno]: https://kyverno.io/
[ESO]: https://external-secrets.io/
[flagd]: https://flagd.dev/

[Prometheus]: https://prometheus.io/
