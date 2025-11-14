# NestJS CLI Useful Commands

## General

```
$ nest --help          # Show CLI help
$ nest -v              # Show CLI version
$ nest info | i        # Display project info
```

## Create Project

```
$ nest new <project-name>       # Create a new NestJS project
$ nest new my-app --package-manager yarn   # Use specific package manager
```

## Start & Build

```
$ nest start                     # Run the app (alias: npm run start)
$ nest start:dev                 # Run in development mode (with hot reload)
$ nest build                     # Build project
```

## Add Libraries

```
$ nest add <library>             # Add external library support (e.g., nest add @nestjs/swagger)
```

## Generate Elements

```
$ nest generate <schematic> <name>   # Or alias: nest g <schematic> <name>
```

### Available Schematics

| Name          | Alias       | Description                              |
| ------------- | ----------- | ---------------------------------------- |
| application   | application | Generate a new application workspace     |
| class         | cl          | Generate a class                         |
| configuration | config      | Generate CLI configuration file          |
| controller    | co          | Generate a controller                    |
| decorator     | d           | Generate a custom decorator              |
| filter        | f           | Generate a filter                        |
| gateway       | ga          | Generate a WebSocket gateway             |
| guard         | gu          | Generate a guard                         |
| interceptor   | itc         | Generate an interceptor                  |
| interface     | itf         | Generate an interface                    |
| library       | lib         | Generate a library (monorepo)            |
| middleware    | mi          | Generate middleware                      |
| module        | mo          | Generate a module                        |
| pipe          | pi          | Generate a pipe                          |
| provider      | pr          | Generate a provider                      |
| resolver      | r           | Generate GraphQL resolver                |
| resource      | res         | Generate CRUD resource                   |
| service       | s           | Generate service                         |
| sub-app       | app         | Generate a new application in a monorepo |

### Example Usage

```
$ nest g co users       # Generate UsersController
$ nest g s users        # Generate UsersService
$ nest g mo users       # Generate UsersModule
$ nest g res posts      # Generate CRUD resource for Posts
```