---
title: "Monolito modular: cada módulo a lo suyo"
subtitle: Catorce personas en una sala de doce porque catering podía cambiar la reserva
description: "Qué es un monolito modular en .NET y cómo separar sus módulos con proyectos, tipos internal y una API pública, con un ejemplo de reservas y catering."
date: 2026-12-12
topic: desarrollo
series: concepts
published: false
---

Un monolito modular es una aplicación que se despliega como una sola pieza, pero que por dentro está dividida en módulos según lo que hace el negocio: reservas, catering, facturación. Cada módulo es dueño de su código y de sus datos, y los demás solo pueden pedirle cosas a través de lo que él decide publicar.

Lo que lo distingue de un monolito sin más es que un módulo no puede meter mano en otro, aunque los dos corran en el mismo proceso.

## Catorce personas en una sala de doce

La sala de Berlín está reservada para doce, que son las que caben. A media mañana se apuntan dos más a la comida y hay que pedir catorce menús. La forma más rápida está a una línea:

```csharp
public string Order(Guid bookingId, int people, string menu)
{
    var booking = bookings.All.Single(b => b.Id == bookingId);

    booking.Attendees = people;

    return $"Ordered {booking.Attendees} x {menu} for {booking.RoomName}";
}
```

Compila y el pedido sale con catorce menús. Y ahora tienes una reserva de catorce personas en una sala de doce, porque quien comprueba el aforo es el módulo de reservas y nadie le ha preguntado.

Quien escribió esa línea tenía prisa y el código se lo permitía. La revisión puede que lo vea. El compilador lo ve siempre, si le dejas.

## Que lo impida el compilador

En .NET, la forma barata de separar módulos es un proyecto para cada uno y marcar como `internal` todo lo que los demás no deban usar. En la demo hay tres proyectos: `Reservations`, `Catering` y un `Host` que los une. `Reservations` publica una interfaz y poco más:

```csharp
public interface IReservationsApi
{
    Guid Reserve(string roomName, int capacity, int attendees);

    BookingSummary? Find(Guid id);

    bool TryChangeAttendees(Guid id, int attendees);
}
```

La clase `Booking` es `internal`, y el aforo se comprueba dentro de ella:

```csharp
public bool TryChangeAttendees(int attendees)
{
    if (attendees > Capacity)
    {
        return false;
    }

    Attendees = attendees;
    return true;
}
```

Catering ya no puede cambiar el número. Tiene que pedirlo, y reservas puede decir que no:

```csharp
public string Order(Guid bookingId, int people, string menu)
{
    if (!reservations.TryChangeAttendees(bookingId, people))
    {
        return $"{people} people do not fit: nothing ordered";
    }

    return $"Ordered {people} x {menu}";
}
```

Si alguien intenta usar `Booking` desde catering, el error llega antes de ejecutar nada:

```
error CS0122: 'Booking' is inaccessible due to its protection level
```

## Lo que el compilador no ve

`internal` protege tus clases, pero no tus tablas. Si los dos módulos comparten base de datos, catering puede hacer un `UPDATE` sobre las reservas y saltarse el aforo igual que antes, y el compilador no dirá nada.

Por eso la definición habla de código *y* de datos. Dale a cada módulo su propio esquema, o al menos su propio `DbContext`, y no consultes las tablas de otro. Martin Fowler, en [«Monolith First»](https://martinfowler.com/bliki/MonolithFirst.html), pide cuidar la modularidad «at the API boundaries and how the data is stored»: en la API y en cómo se guardan los datos.

Nada de esto lo impide por sí solo: si quieres que sea imposible, da a cada módulo un usuario que solo tenga permisos sobre su esquema.

## Cuándo merece la pena

Si la aplicación es pequeña y la mantienes tú, probablemente te sobren los tres proyectos. En cuanto haya partes del negocio bien distintas y más de una persona tocándolas, yo empezaría así antes que con microservicios. Tienes un solo despliegue, las llamadas entre módulos son métodos normales y, si algún día hay que sacar uno fuera, ya sabes por dónde cortar.

El código está en la carpeta [`17-modular-monolith`](https://github.com/MookieFumi/concept-pills/tree/main/17-modular-monolith) de concept-pills.
