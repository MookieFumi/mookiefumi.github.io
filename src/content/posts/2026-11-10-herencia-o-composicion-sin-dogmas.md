---
title: "Herencia o composición: ser o tener"
subtitle: La sala de Berlín tiene videoconferencia y pizarra, y con herencia solo puede ser una de las dos
description: "Diferencia entre herencia y composición en C# con un ejemplo de salas de reuniones: dónde se atasca la herencia, cómo lo resuelve la composición y cuándo heredar sigue siendo lo correcto."
date: 2026-11-10
topic: desarrollo
series: concepts
published: true
---

Con la herencia, una clase *es* un tipo de otra y recibe lo que esa otra sabe hacer. Con la composición, una clase *tiene* otros objetos y les encarga el trabajo.

Las dos sirven para reutilizar código. La diferencia se nota cuando algo necesita combinar dos comportamientos.

## La sala que necesita ser dos cosas

Tienes una aplicación para reservar salas de reuniones. Unas tienen videoconferencia y otras pizarra, así que creas dos clases que heredan de `Room`:

```csharp
public abstract class Room(string name, int capacity)
{
    public string Name { get; } = name;

    public int Capacity { get; } = capacity;
}

public class VideoConferenceRoom(string name, int capacity) : Room(name, capacity)
{
    public string StartCall(string meetingLink)
    {
        return $"{Name}: call started at {meetingLink}";
    }
}

public class WhiteboardRoom(string name, int capacity) : Room(name, capacity)
{
    public string CaptureWhiteboard()
    {
        return $"{Name}: whiteboard captured";
    }
}
```

Funciona hasta que llega la sala de Berlín, que tiene las dos cosas. C# solo deja heredar de una clase, así que creas una tercera, `VideoConferenceWhiteboardRoom`, y copias dentro los dos métodos.

Además, quien recibe una `Room` tiene que averiguar de qué clase es antes de poder usarla:

```csharp
foreach (var room in rooms)
{
    switch (room)
    {
        case VideoConferenceWhiteboardRoom both:
            Console.WriteLine(both.StartCall("https://meet.example/berlin"));
            Console.WriteLine(both.CaptureWhiteboard());
            break;
        case VideoConferenceRoom video:
            Console.WriteLine(video.StartCall("https://meet.example/lisbon"));
            break;
        case WhiteboardRoom whiteboard:
            Console.WriteLine(whiteboard.CaptureWhiteboard());
            break;
    }
}
```

Si además llega una pantalla interactiva, hay hasta ocho combinaciones posibles, y cada una que exista es otra clase y otro `case`.

## La sala tiene equipamiento

Con composición hay una sola clase `Room`, que recibe su equipamiento al crearse. Lo único que necesita saber de cada pieza es que se puede preparar:

```csharp
public interface IEquipment
{
    string Prepare(string roomName);
}

public sealed class Room(string name, int capacity, params IEquipment[] equipment)
{
    public string Name { get; } = name;

    public int Capacity { get; } = capacity;

    public IEnumerable<string> Prepare()
    {
        return equipment.Select(item => item.Prepare(Name));
    }
}
```

Cada equipamiento guarda su propio comportamiento. Este es el de la pizarra, y el de la videoconferencia sigue la misma forma:

```csharp
public sealed class Whiteboard : IEquipment
{
    public string Prepare(string roomName)
    {
        return $"{roomName}: whiteboard captured";
    }
}
```

Berlín ya no necesita una clase propia, y el `switch` desaparece:

```csharp
var rooms = new[]
{
    new Room("Lisbon", 8, new VideoSystem()),
    new Room("Madrid", 6, new Whiteboard()),
    new Room("Berlin", 12, new VideoSystem(), new Whiteboard()),
};

foreach (var line in rooms.SelectMany(room => room.Prepare()))
{
    Console.WriteLine(line);
}
```

La salida es la misma que con la herencia. La pantalla interactiva sería una clase que implementa `IEquipment` y un argumento más al crear la sala, sin tocar `Room` ni el bucle.

## Lo que cuesta la composición

El consejo viene de *Design Patterns*, el libro de la «banda de los cuatro»: «Favor object composition over class inheritance». Los autores explican que la herencia ata la clase hija a los detalles de la clase padre. También avisan del precio de la composición: hay más objetos y, para entender qué hace el sistema, tienes que mirar cómo se combinan.

En el ejemplo, para saber qué pasa al preparar Berlín ya no basta con abrir una clase: hay que mirar con qué se creó.

## Cuándo heredar

Hereda cuando la relación sea de verdad «es un» y todo el código que usa la clase padre funcione igual con la hija. `ArgumentNullException` hereda de `ArgumentException` y no sorprende a nadie, porque un argumento nulo es un argumento inválido.

Yo uso composición cuando las variantes se pueden combinar o cambiar con el tiempo, como en una sala que hoy tiene pizarra y mañana puede estrenar pantalla. Para heredar quiero un «es un» que vaya a seguir siéndolo.

El código de las dos versiones, para ejecutar y comparar, está en la carpeta [`01-composition`](https://github.com/MookieFumi/concept-pills/tree/main/01-composition) de concept-pills.
