# Security tips 

For sensitive information like api keys, passwords, secrets etc. we don't want to commit those to repo ever (even if we remove them after they will appear in commit history forever).

# Best practices:

# Backend: 
application.properties is committed. If you ever add a real DB password, Redis URL, or API key there, it would be exposed. Prefer:
Environment variables (e.g. SPRING_DATASOURCE_PASSWORD), or
A local config file that is not committed, e.g. application-local.properties, and add that to *.gitignore.*

# Frontend

Keep using env vars for anything sensitive and never put secrets in variables that start with NEXT_PUBLIC_.
We could add a application-local.properties to .gitignore

