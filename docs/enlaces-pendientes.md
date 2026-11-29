# Enlaces pendientes

Enlaces internos que ya están decididos pero que todavía no se pueden poner, porque apuntan a un borrador. Si se pusieran antes, el post de origen enlazaría a una página que no existe y `scripts/check-links.mjs` haría fallar el CI.

`/publish-post` lee este fichero al publicar: aplica las filas cuyo **destino** es el post que se publica y las borra de aquí en el mismo commit. Las propuestas salen normalmente de `seo-linker`.

Cada fila lleva la frase literal del post de origen, para buscarla y sustituirla. Si la frase ya no está igual (porque el post de origen ha cambiado), revisa la propuesta en lugar de forzarla.

| Destino (borrador) | Origen (publicado) | Frase actual | Frase con enlace |
| --- | --- | --- | --- |
| `2027-01-05-broken-authentication-token-caducado` | `2026-08-17-oauth-oidc-keycloak-entra-id` | En ASP.NET Core, el middleware de JWT Bearer hace los cuatro primeros pasos por ti, siempre que le indiques la `Authority` y la `Audience`. | En ASP.NET Core, el middleware de JWT Bearer hace los cuatro primeros pasos por ti, siempre que le indiques la `Authority` y la `Audience`, aunque [por defecto acepta tokens caducados durante cinco minutos más](/2027-01-05-broken-authentication-token-caducado#qué-valida-jwtbearer-por-defecto). |
| `2027-01-05-broken-authentication-token-caducado` | `2026-09-29-server-sent-events-minimal-apis` | Para la pantalla de una sala, lo habitual es autenticar con una cookie del mismo dominio o leer el stream con `fetch`, que sí admite cabeceras, a costa de parsear los eventos a mano. | Para la pantalla de una sala, lo habitual es autenticar con una cookie del mismo dominio o leer el stream con `fetch`, que sí admite cabeceras, a costa de parsear los eventos a mano, en lugar de [pasar el token en la URL, que acaba en los logs](/2027-01-05-broken-authentication-token-caducado#tokens-en-la-url). |
| `2027-01-05-broken-authentication-token-caducado` | `2026-09-26-openapi-autenticacion-scalar` | `AddJwtBearer` no lleva ni emisor, ni audiencia, ni clave en el código. | `AddJwtBearer` no lleva ni emisor, ni audiencia, ni clave en el código ([qué valida por defecto y qué margen da a los tokens caducados](/2027-01-05-broken-authentication-token-caducado#qué-valida-jwtbearer-por-defecto)). |
