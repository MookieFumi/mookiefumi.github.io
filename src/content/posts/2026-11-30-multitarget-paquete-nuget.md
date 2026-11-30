---
title: "Multitarget de un paquete NuGet: .NET 10, .NET 8 y .NET Standard en un solo .nupkg"
subtitle: TargetFrameworks, #if, dependencias por framework y cómo comprobar que el paquete lleva lo que crees
description: "Multitarget de un paquete NuGet en .NET: TargetFrameworks, #if, dependencias por framework, qué matriz elegir en 2026 y EnablePackageValidation."
date: 2026-11-30
topic: dotnet
series: gobernanza-dotnet
published: false
---

Tienes una librería interna, el cliente de la API de reservas de salas, y la usan tres equipos. Uno ya está en .NET 10. Otro sigue en .NET 8, [sin soporte desde el 10 de noviembre](https://learn.microsoft.com/lifecycle/end-of-support/end-of-support-2026), y no migrará hasta el trimestre que viene. Y hay un servicio viejo en .NET Framework 4.8 que nadie quiere tocar.

Las dos salidas habituales tienen coste: o publicas tres paquetes, o compilas solo contra `netstandard2.0` y renuncias a `FrozenSet`, `DateOnly` y todo lo que ha llegado a .NET en los últimos años. Hay una tercera: un único paquete con un ensamblado por framework, y que NuGet le dé a cada consumidor el mejor que pueda usar. Eso es el multitarget.

En esta serie ya hemos centralizado las [versiones de los paquetes con CPM](/2026-09-13-central-package-management-nuget) y las [propiedades de build en `Directory.Build.props`](/2026-09-12-directory-build-props-contrato-calidad), y lo hemos metido todo en una [plantilla de solución](/2026-11-09-templates-soluciones-dotnet-deja-de-copiar-el-ultimo-repo). Aquí toca el otro lado: publicar un paquete que sirva a todos.

## TargetFrameworks, con ese

Todo empieza con una letra. `<TargetFramework>` compila para un framework; `<TargetFrameworks>`, en plural y separado por punto y coma, para varios:

```xml
<Project Sdk="Microsoft.NET.Sdk">

  <PropertyGroup>
    <TargetFrameworks>net10.0;net8.0;netstandard2.0</TargetFrameworks>
    <LangVersion>latest</LangVersion>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <PackageId>Reservas.Cliente</PackageId>
  </PropertyGroup>

</Project>
```

`dotnet build -c Release` compila el proyecto tres veces, una por framework, en `bin/Release/net10.0/`, `bin/Release/net8.0/` y `bin/Release/netstandard2.0/`. `dotnet pack` mete cada resultado en su carpeta `lib/`:

```text
lib/net10.0/Reservas.Cliente.dll
lib/net8.0/Reservas.Cliente.dll
lib/netstandard2.0/Reservas.Cliente.dll
```

Al instalarlo, NuGet elige la carpeta [compatible más cercana](https://learn.microsoft.com/dotnet/standard/library-guidance/nuget-package-compatibility-rules) al framework del consumidor: una app en .NET 9 recibe la de `net8.0` y una de .NET Framework 4.8 la de `netstandard2.0`. Para no esperar a las tres compilaciones mientras desarrollas, `dotnet build -f net10.0` compila solo una.

Si la solución tiene varios proyectos que se empaquetan, no repitas la lista en cada `.csproj`: ponla en un `Directory.Build.props` dentro de `src/`, igual que el resto de normas de build.

## Código distinto por framework con #if

El SDK define un símbolo de preprocesador por framework. Los útiles son los [`_OR_GREATER`](https://learn.microsoft.com/dotnet/standard/frameworks#preprocessor-symbols): `NET8_0_OR_GREATER` existe al compilar para .NET 8, 9, 10 y siguientes. También están `NETSTANDARD2_0` y `NETFRAMEWORK`.

En el catálogo de salas, el conjunto de salas es un `FrozenSet` donde viene de serie y un `HashSet` donde haría falta otro paquete, y quien tiene `DateOnly` recibe una sobrecarga extra:

```csharp
#if NET8_0_OR_GREATER
using System.Collections.Frozen;
#endif

public sealed class CatalogoSalas
{
#if NET8_0_OR_GREATER
    private readonly FrozenSet<string> _salas;
#else
    private readonly HashSet<string> _salas;
#endif

    public CatalogoSalas(IEnumerable<string> salas)
    {
#if NET8_0_OR_GREATER
        _salas = salas.ToFrozenSet(StringComparer.OrdinalIgnoreCase);
#else
        _salas = new HashSet<string>(salas, StringComparer.OrdinalIgnoreCase);
#endif
    }

    public bool Existe(string sala) => _salas.Contains(sala);

    public bool EstaLibre(string sala, DateTime dia) =>
        Existe(sala) && dia.DayOfWeek != DayOfWeek.Sunday;

#if NET8_0_OR_GREATER
    public bool EstaLibre(string sala, DateOnly dia) =>
        EstaLibre(sala, dia.ToDateTime(TimeOnly.MinValue));
#endif
}
```

Fíjate en la sobrecarga: `net8.0` tiene todo lo que tiene `netstandard2.0` y algo más, nunca algo menos. Si no, el paquete rompe en ejecución; lo vemos en la validación.

Mantén los `#if` pequeños. Si una clase empieza a tener más ramas que código, sepárala en ficheros parciales por framework y deja que el `.csproj` decida cuál compila.

## Dependencias solo donde hacen falta

El catálogo tiene también un método `SalasLibresAsync` que devuelve un `IAsyncEnumerable<string>`. En .NET 8 y 10 viene de serie; en `netstandard2.0` necesita el paquete `Microsoft.Bcl.AsyncInterfaces`. La referencia lleva una condición:

```xml
<ItemGroup Condition="'$(TargetFramework)' == 'netstandard2.0'">
  <PackageReference Include="Microsoft.Bcl.AsyncInterfaces" />
</ItemGroup>
```

Con Central Package Management no cambia nada: la versión sigue en `Directory.Packages.props` y la condición vive en el proyecto. El `.nuspec` generado lo refleja, con la dependencia solo en el grupo que la necesita:

```xml
<dependencies>
  <group targetFramework="net8.0" />
  <group targetFramework="net10.0" />
  <group targetFramework=".NETStandard2.0">
    <dependency id="Microsoft.Bcl.AsyncInterfaces" version="10.0.0" exclude="Build,Analyzers" />
  </group>
</dependencies>
```

Así el equipo de .NET 10 no arrastra un polyfill que no usa. Es lo que [recomienda Microsoft](https://learn.microsoft.com/dotnet/standard/library-guidance/nuget-package-compatibility-rules#summary): no añadir dependencias `Microsoft.Bcl.*` en los frameworks que ya traen esa funcionalidad.

## Qué matriz elegir a finales de 2026

A día de hoy, [según Microsoft](https://learn.microsoft.com/dotnet/core/releases-and-support), solo tienen soporte .NET 10 (LTS) y .NET 11 (STS), los dos hasta noviembre de 2028. .NET 8 y .NET 9 ya no tienen. También tiene soporte .NET Framework 4.8.1, que sigue el ciclo de vida de Windows. Pero la matriz la deciden tus consumidores.

| Framework | Inclúyelo si… | Qué cuesta |
| --- | --- | --- |
| `netstandard2.0` | Tienes consumidores en .NET Framework | Sin APIs modernas y con polyfills |
| `net8.0` | Algún consumidor no ha migrado todavía | Un framework sin soporte en tu build |
| `net10.0` | Usas APIs de .NET 10, o vas a quitar `net8.0` pronto | Una compilación más |
| `net11.0` | Usas una API que solo existe en .NET 11 | Otra compilación y otro runtime en CI |
| `net9.0` | Nunca | Sin soporte, y `net8.0` ya lo cubre |
| `netstandard2.1` | Casi nunca | [.NET Framework no lo implementa](https://learn.microsoft.com/dotnet/standard/net-standard) |

En el ejemplo, el ensamblado de `net10.0` es igual que el de `net8.0`, porque no uso nada de .NET 10. Lo dejo porque añadir un framework cuesta una compilación y quitarlo cuesta una versión mayor: el día que borres `net8.0`, los consumidores de .NET 10 seguirán teniendo su carpeta y no caerán a `netstandard2.0`. Y quitar un framework es un cambio incompatible que conviene hacer en una versión mayor.

## Comprueba el paquete, no el proyecto

Que compile no quiere decir que el paquete esté bien. El error típico del multitarget es este: alguien sustituye una firma solo en una rama del `#if`.

```csharp
#if NET8_0_OR_GREATER
    public bool EstaLibre(string sala, DateOnly dia) => Existe(sala);
#else
    public bool EstaLibre(string sala, DateTime dia) => Existe(sala);
#endif
```

Compila en los tres frameworks. Pero una librería compilada contra `netstandard2.0` que llama a `EstaLibre(string, DateTime)`, dentro de una app de .NET 10, recibe el ensamblado de `net10.0`, donde ese método no existe: `MissingMethodException` en producción.

La validación de paquetes del SDK lo detecta al empaquetar. Basta una propiedad:

```xml
<EnablePackageValidation>true</EnablePackageValidation>
```

Y `dotnet pack` falla:

```text
error CP0002: Member 'bool Reservas.Cliente.CatalogoSalas.EstaLibre(string, System.DateTime)'
exists on lib/netstandard2.0/Reservas.Cliente.dll but not on lib/net8.0/Reservas.Cliente.dll
```

Si además añades `<PackageValidationBaselineVersion>` con la última versión publicada, compara el paquete con ella: [detecta cambios incompatibles](https://learn.microsoft.com/dotnet/fundamentals/apicompat/package-validation/baseline-version-validator) y frameworks que has dejado de incluir.

Lo otro que falta son tests en cada framework. El proyecto de tests también lleva `<TargetFrameworks>net10.0;net8.0</TargetFrameworks>` y, en el [workflow de GitHub Actions](/2026-09-16-hacer-cumplir-normas-dotnet-github-actions), instalas los dos runtimes:

```yaml
- uses: actions/setup-dotnet@v6
  with:
    dotnet-version: |
      8.0.x
      10.0.x
- run: dotnet test -c Release
```

`dotnet test` sin `-f` [ejecuta los tests en todos los frameworks](https://learn.microsoft.com/dotnet/core/tools/dotnet-test-vstest) del proyecto. Para probar la rama de `netstandard2.0` de verdad, añade `net48` a los tests y ejecútalos en un runner de Windows. Si no lo haces, es código que se publica sin haberse ejecutado nunca.

## Cuándo no hacer multitarget

- **Si el código es idéntico en todos los frameworks.** Sin `#if` ni dependencias condicionales, un solo `netstandard2.0` sirve a todos con un tercio de build; un solo `net10.0`, si todos tus consumidores están ya en .NET 10.
- **Si tus consumidores son tus servicios y van todos en la misma versión.** Un único framework y que migren juntos.
- **Si no vas a testear cada framework.** Cada framework multiplica el tiempo de build y de tests, y cada `#if` es una rama más que probar.
- **Para generadores de código y analizadores.** Van en `netstandard2.0` porque el compilador también se ejecuta dentro de Visual Studio, que corre sobre .NET Framework. Es una obligación, no una elección, y no es multitarget.

## Lo que tiene que llevar tu paquete

Una carpeta `lib/` por cada framework que usan de verdad tus consumidores, dependencias solo donde hacen falta y `EnablePackageValidation` activado. Con ella, el SDK comprueba que las carpetas cuentan la misma historia; sin ella, lo descubre un consumidor.

Si la versión del paquete todavía la escribe alguien a mano, el [versionado automático con GitVersion](/2026-09-21-gitversion-versionado-semantico-dotnet) cierra el círculo.
