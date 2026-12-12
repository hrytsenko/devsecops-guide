---
marp: true
theme: guide
lang: en
title: DevSecOps Guide
description: An opinionated guide for senior engineers who build DevSecOps in their organizations.
paginate: true
---

# DevSecOps Guide

An opinionated guide for senior engineers who build DevSecOps in their organizations.

- **Model** defines the core concepts of delivery.
- **Principles** describe how teams deliver and run software, and what each component does so the platform can run it.
- **Practices** apply the principles to components, pipelines, environments, and the platform, in stages of concrete steps.

---

# Model

- **People and agents** form teams, work under the same controls, and make and review changes interchangeably, unless a control requires a person. Each team owns its components and their changes.
- **Path to production** is the one path that each change takes, from its commit to its release to users, through pipelines that deploy it to environments. Once a change merges, only automated checks stand between it and production.
- **Software factory** is the platform together with the teams that deliver through it, and turns every change into a running component under the same controls. The platform team owns the platform, which provides pipelines, environments, and backing services to every team.

---

<!-- _header: Model -->

# Topology

Each team owns its components, and the platform team owns the platform, which provides pipelines and environments to every team.

![h:380 Topology: teams own components, which use the platform, and the platform team owns the platform, which includes pipelines and environments.](../src/assets/diagrams/topology.svg)

---

<!-- _header: Principles -->

# DevSecOps principles

Ship fast and safely with shared ownership and automation at every stage.

- **Everything as code.** Define every input to delivery as code, change it only through review, and reconcile what runs with what the repository declares.
- **Shift left.** Run every check that gives fast feedback where the change is made, and rerun the same checks in the pipeline, so local results predict its verdict.
- **Self-service.** Offer platform capabilities that teams provision themselves rather than through tickets, each with its controls built in, so the fastest path is also the safe one.
- **Zero trust.** Trust no person, pipeline, agent, or artifact by default: each proves its identity or provenance, and actors get only short-lived, least-privilege access.
- **Closed loop.** Return production signals and delivery metrics to the team that owns each change, and end each incident with a fix and a new check.

---

<!-- _header: Principles -->

# Cloud native principles

Scale delivery with components that pipelines deliver and environments run the same way.

- **Portable package.** Ship each component as a self-contained package that the pipeline builds once and promotes through every environment, so production runs exactly what was tested.
- **External configuration.** Read configuration from outside the package, and get identity and credentials from the environment at runtime, so the package contains no secrets.
- **Explicit interface.** Expose and consume capabilities through explicit interfaces and keep them backward compatible, so each component deploys and rolls back independently.
- **External state.** Keep persistent and shared state in backing services, so the environment can scale, update, and replace instances at any time without losing work.
- **Built-in telemetry.** Report health and emit logs, metrics, and traces in standard formats, so the environment operates every component the same way.

---

<!-- _header: Practices -->

# Components

Design each component with its threats, interfaces, and access as code.

- **Assess.** Settle the threats that each component faces and the controls that counter them.
- **Specify.** Declare the interfaces that each component provides and keep them compatible.
- **Authorize.** Verify who is behind each request and what they may do.

Every component goes through the same stages, so every change to it keeps its threats, interfaces, and access up to date, whether a person or an agent makes it.

---

<!-- _header: Practices -->

# Pipelines

Move each change along one automated path to production.

- **Merge.** Decide how changes enter the main branch.
- **Build.** Turn each change into the package that every environment runs.
- **Deploy.** Provision each environment and run what its repositories declare.
- **Promote.** Move each verified package through environments to production.
- **Release.** Expose the functionality of each new version to users.

Every component goes through the same stages, so the same controls apply to every change, whether a person or an agent made it.

---

<!-- _header: Practices -->

# Environments

Run each component isolated, observed, and recoverable in every environment.

- **Isolate.** Confine each component to its own scope.
- **Observe.** Return the signals and threats of each component to its team.
- **Respond.** Analyze, contain, and mitigate incidents.
- **Recover.** Keep components available and restore their state.

Every component runs under the same controls in every environment, so a team operates each of its components the same way, whether a person or an agent does the work.

---

<!-- _header: Practices -->

# Platform

Offer each team self-service capabilities with their controls built in.

- **Offer.** Publish each capability with its docs and controls built in.
- **Onboard.** Create each component with everything it needs in one request.
- **Evolve.** Change capabilities and controls without breaking the teams that use them.

Every team gets each capability through the same templates and APIs, so every component starts and grows under the same controls, whether a person or an agent requests it.

---

<!-- _header: DevSecOps Guide -->

# Where to start

The guide describes the path to production that delivery grows into, not its first setup.

- **Map the path.** Follow how changes reach production today through the stages of each practice, and decide for each step whether to adopt it now, later, or with a tool already in use.
- **Delegate to agents.** First let them comment on changes and analyze incidents with read-only access, then let them make changes that others review, and only then count their approvals, except where a control requires a person.
- **Start thin.** Begin the platform with a few capabilities, whose docs give examples that teams apply by hand, and add templates as more teams use them.

Read the guide for the steps and tools of each stage: [DevSecOps Guide](https://hrytsenko.github.io/devsecops-guide/)
