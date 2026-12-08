---
titulo: CV maestro (fuente de verdad de CV y LinkedIn)
estado: borrador 1, 2026-12-08
privacidad: Documento de trabajo, no publicado en la web. El teléfono no se incluye en este texto (sí figura en el PDF anterior de referencia, por decisión de Mookie).
---

# CV maestro de Miguel Ángel Martín Hernández

Este documento es la única fuente de verdad. El CV (PDF) y cada sección de LinkedIn se derivan de aquí. Si cambia un dato, se cambia primero aquí y luego en los dos sitios.

Las marcas TBD son datos pendientes. Ahora mismo no queda ninguna abierta.

## 1. Identidad

| Campo | Valor |
|---|---|
| Nombre en CV y LinkedIn | Miguel Ángel Martín Hernández (apellido completo, decidido) |
| Nombre en el blog | Miguel A. Martín Hrdez (nickname mookie) |
| Correo | me@mookiefumi.com |
| Blog | https://www.mookiefumi.com (usar https) |
| GitHub | https://github.com/MookieFumi |
| LinkedIn | https://www.linkedin.com/in/mookiefumi/ |
| Ubicación | Madrid y alrededores |
| Teléfono y foto | Se mantienen en el CV (en LinkedIn no van) |

## 2. Titular

Base: **.NET Technical Lead & Cloud Solution Architect**. Más adelante se añade IA.

Opciones para LinkedIn (máx. 220 caracteres):
- A: .NET Technical Lead & Cloud Solution Architect | APIs, Azure y Kubernetes | Escribo en mookiefumi.com
- B: .NET Technical Lead & Cloud Solution Architect | .NET, Azure e IA aplicada (RAG y agentes) | mookiefumi.com
- D (descartada): ... | Llevando la IA a las aplicaciones .NET | mookiefumi.com
- **E (elegida, 2026-12-08): .NET Technical Lead & Cloud Solution Architect | IA en equipos de desarrollo**
- C: Tech Lead .NET y arquitecto cloud en Prosegur | Minimal APIs, EF Core, Aspire y seguridad de APIs

## 3. Experiencia (versión canónica)

Orden inverso. Todos los puestos en español, mismas fechas y mismos nombres en CV y LinkedIn.

| Desde | Hasta | Empresa | Puesto |
|---|---|---|---|
| sept. 2021 | actualidad | Prosegur | .NET Technical Lead & Cloud Solution Architect |
| jul. 2019 | sept. 2021 | Neoris (proyectos de Prosegur) | Mobile Software Architect & Xamarin Technical Lead |
| sept. 2018 | jul. 2019 | Cognizant | Senior Xamarin Developer |
| feb. 2017 | sept. 2018 | Analyticalways | Mobile Development Architect / Xamarin Developer |
| oct. 2015 | feb. 2017 | Analyticalways | Development Architect (backend .NET) |
| feb. 2013 | oct. 2015 | TAB Consultores | Desarrollador .NET sénior |
| jun. 2012 | oct. 2015 | Freelance | Desarrollador .NET (portal de empleo SILBO, Ayto. de Boadilla del Monte) |
| abr. 2009 | ene. 2013 | ATJ Consultores | Desarrollador .NET |
| abr. 2007 | mar. 2009 | TAB Consultores | Desarrollador .NET (ERP: CityTime, Rail Gourmet, MarketLife) |
| dic. 2003 | abr. 2007 | FCC | Responsable del centro de control de galerías de servicio (Ayto. de Madrid) |
| jul. 2000 | nov. 2003 | Vega y Borrego Consultores | Programador junior / sénior (GIS, Visual Basic 6) |
| jun. 1999 | jun. 2000 | Logic Control | Desarrollador junior |

Pendiente de decidir:
- Freelance Xamarin jun. 2017 a jul. 2019: fue en paralelo a Analyticalways y Cognizant. Se declara como «Freelance (en paralelo)» solo en el CV, no en LinkedIn (decisión de Mookie).
- Resumen del periodo 1999 a 2009 en pocas líneas (propuesta): una línea por empresa y sin keywords.

### Prosegur (sept. 2021 a la actualidad)

Resumen del puesto (una línea, bajo el título):
Coordino técnicamente a 4 equipos .NET (16 personas) y diseño arquitecturas cloud en Azure.

Logros (en LinkedIn y CV van los mismos, en este orden, bajo el encabezado «Últimos logros más relevantes»):
- Migré a SQL Server, con Minimal APIs de .NET, la ingesta de 450.000 registros diarios de la instancia de LATAM. Venía de MongoDB y no escalaba: la arquitectura previa hacía muy costosa la modificación de cualquier dato.
- Coordino técnicamente a 4 equipos .NET con 16 personas. Defino el estándar de trabajo con .NET e IA y lo sostengo con pair programming, mentoría en .NET, revisiones de código, harnesses de IA y un agente de gobernanza .NET que forma parte de los repositorios internos .NET (primer paso de la software factory, previo a aplicar SDD en todos ellos).
- Impulso el desarrollo guiado por especificaciones (SDD). Más allá de OpenSpec o Spec Kit, capturo el contexto del sistema para que lo usen personas y agentes de IA. Resultado: se reducen en gran medida los silos de conocimiento y los agentes de IA generan código coherente con el sistema.
- Automatizo todo el proceso, despliegue incluido, con análisis estático (SonarQube, Veracode) y CI/CD en Azure DevOps, GitHub Actions y Jenkins, para evitar fallos humanos.
- Introduje los tests de integración con Testcontainers. Los equipos refactorizan con seguridad y comprueban que el sistema funciona de arriba abajo como se espera. Además, se evitan despliegues con infraestructura que aún no está disponible, como cambios en la base de datos.

Cómo coordino (apoyo para el texto largo del CV y la entrevista, no se publica tal cual): marcar el estándar de trabajo (.NET e IA), practicar pair programming, mentorizar en .NET, revisar código y mantener el contexto del sistema al alcance de los equipos.

### Neoris y años Xamarin (resumen para ambos)
- Productos móviles para Prosegur en Xamarin Forms/Classic y Android nativo (Kotlin).
- Patrones MVVM (Xamarin) y MVP/MVVM (Android) para productos escalables.
- Librerías compartidas como paquetes NuGet (autenticación, contexto de aplicación, conexión a APIs).
- Pipelines YAML en Azure DevOps y GitHub Actions; publicación en Google Play y App Store.

## 4. Acerca de (borrador)

> Llevo más de 25 años haciendo software con .NET. Hoy lidero equipos técnicos y diseño arquitecturas en Azure para Prosegur: APIs seguras, acceso a datos, integración continua y calidad de código.
>
> Escribo en mookiefumi.com sobre lo que aprendo en el camino: Minimal APIs, Aspire, EF Core, seguridad de APIs y, cada vez más, IA aplicada a .NET. Tengo proyectos abiertos en GitHub (MookieFumi), entre ellos un asistente RAG que responde con citas a partir del propio blog.
>
> Me interesa que las cosas funcionen en producción, no solo en la demo.

Versión larga aplicada en LinkedIn (2026-12-08, apertura A, ver linkedin-textos.md). Sustituye al borrador corto. Pendiente: pasar unslop.

## 5. Aptitudes (LinkedIn)

Hoy: Xamarin ×3, integración continua, Scrum, C#, Entity Framework, LINQ, SQL Server, Jenkins.

Propuesta de las 10 primeras: C#, .NET, ASP.NET Core, Minimal APIs, Entity Framework Core, Microsoft Azure, Azure DevOps, Kubernetes, Arquitectura de software, Liderazgo técnico. Después: Aspire, OpenAPI, seguridad de APIs (OWASP), CI/CD, SQL Server, Xamarin/MAUI. IA: se añade cuando haya algo publicado.

## 6. Formación y certificaciones

- IFE (Cámara de Comercio de Madrid), Técnico superior en desarrollo de aplicaciones informáticas (FPIII), 1997 a 1999.
- Xamarin Certified Mobile Developer (Microsoft/Xamarin), 2018. Caducada en 2020. Se mantiene en CV y LinkedIn (decisión de Mookie).
- Cursos: se quitan los antiguos (AngularJS, PhoneGap, Vue.js, ES6, MVC 2). Se conserva solo el curso de campusMVP de Xamarin/C# y la certificación Xamarin.
- Idiomas: español nativo; inglés B2. Texto para el CV y LinkedIn: «Inglés B2: lectura y escritura técnica sólidas; la conversación oral, en recuperación». (Decisión de Mookie: nivel B2, con la fluidez oral mejorable por falta de práctica en los últimos 6 años.)

## 7. Proyectos y presencia pública

### Mookie Studio (github.com/mookie-studio) (estudio propio, decisión de Mookie)

Estudio que construye software de negocio multi-tenant, centrado y pequeño. Productos hoy:

- **Entry Hub (producto principal).** API de reserva de salas en .NET 10: Minimal APIs en vertical slices, EF Core 10, PostgreSQL 17, orquestada con Aspire 13 y desplegada en Kubernetes. Reglas de reserva, roles JWT y ocupación en directo. CI, releases con SemVer/GitVersion, Conventional Commits y Dependabot; documentación de la API publicada (mookie-studio.github.io/entry-hub). Su frontend, `entry-hub-frontend` (v1.0.0): React 19, TypeScript estricto, Tailwind, TanStack Query, Supabase Auth, tests con Vitest y Playwright con comprobaciones de accesibilidad. Es también el código de la serie del blog sobre Minimal APIs y Aspire.
- **Just Looking.** Catálogo de productos multi-tenant (.NET 10 Minimal API + React): back office para cada negocio y catálogo público para sus visitantes. Con ADRs, documentación funcional y sistema de diseño propio.
- **Flatly.** Plataforma para personas que comparten piso: pisos e invitaciones, tareas, comunicación con el propietario. .NET 10, Aspire, React. Estado: MVP 1 en desarrollo (diciembre 2026).

Texto corto para LinkedIn y CV (borrador): «Mookie Studio: estudio propio donde construyo y publico productos reales en .NET 10 y React. El principal es Entry Hub, una API de reservas con Minimal APIs, EF Core, Aspire y Kubernetes, que además es el código de mi serie del blog.»

### Otros repositorios (github.com/MookieFumi)
ef-core-pills, concept-pills, dotnet-api-template (plantilla `dotnet new launchpad-api`), ai-ask-your-blog (RAG que responde con citas), ai-agent-sql-ef (agente para SQL y EF Core).

### Blog
mookiefumi.com, más de 80 posts y creciendo (81 visibles a 8/12/2026; se actualiza la cifra al redondear).

### LinkedIn, sección Destacado
Enlace al blog, a Entry Hub y a 2 o 3 posts.

## 8. Reglas de estandarización

- Mismo nombre, mismos puestos y mismas fechas en CV y LinkedIn. Se editan primero aquí.
- Español en todo; versión en inglés del CV solo derivada de este documento.
- Mismos nombres de tecnologías y mayúsculas: ASP.NET Core, Entity Framework Core, Azure DevOps, MVVM, SonarQube.
- Verbos en presente para el puesto actual y en pasado para los anteriores.
- Los textos finales pasan unslop.
- Este documento vive en docs/cv-linkedin/ del repo del blog; no incluye teléfono ni foto. El PDF del CV anterior (cv-anterior-2026-12.pdf) está en la misma carpeta como referencia y sí los incluye.

## 9. Cambios pendientes en LinkedIn y en el CV

| Dónde | Cambio |
|---|---|
| LinkedIn, nombre | Con tildes, según sección 1 |
| LinkedIn, titular | Según sección 2 |
| LinkedIn, Prosegur | Título nuevo y descripción (sección 3) |
| LinkedIn, Neoris | Título «Mobile Software Architect & Xamarin Technical Lead», hasta sept. 2021 |
| LinkedIn, TAB | Corregir «Desarrolador» y la fecha de fin |
| LinkedIn, Acerca de | Sección 4 |
| LinkedIn, Aptitudes y Destacado | Secciones 5 y 7 |
| CV | Pasar a español, resumen de perfil, Prosegur en presente, quitar cursos antiguos, un solo formato de fechas, https en el blog |
