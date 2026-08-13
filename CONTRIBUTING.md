# Contributing

We accept contributions of every kind: documentation, code, artwork. Any help is greatly
appreciated. This document contains everything needed to get started with your first contribution.

## Contributing Code

The source code lives on [GitLab](https://gitlab.com/bitspur/misc/xmpp-ts) and contributions go
through merge requests.

For smaller patches and bug fixes just go ahead and either report an issue or submit a merge
request.

It is usually a good idea to discuss major changes with the developers first, this will help us
determine whether the contribution would be a good fit for the project and if it is likely to be
accepted.

### Workflow

- The `main` branch is always stable.
- To work on something new, branch off `main` and give the branch a descriptive name.
- When you are ready, submit a merge request against `main`.

### Development

```sh
make prepare  # one time machine setup (asdf toolchain + pnpm install)
make build
make test     # unit + integration tests (integration needs docker)
make lint
make format
```

Make sure `make lint` and `make test` pass before submitting a merge request, and make sure your
editor respects the [EditorConfig](http://editorconfig.org) configuration file at the root of the
repository.

We invite you to follow
[these guidelines](http://who-t.blogspot.de/2009/12/on-commit-messages.html) to write useful
commit messages.

Additionally, you don't need to add entries to the [CHANGELOG.md](CHANGELOG.md) file, this is our
responsibility.

## Reading List

- [Keep a Changelog](http://keepachangelog.com/)
- [On Commit Messages](http://who-t.blogspot.de/2009/12/on-commit-messages.html)
- [Semantic Versioning](http://semver.org/)
