# Guía para RRHH

[English](../en/user-guide.md) · **Español**

> De momento, úsalo solo con datos de prueba. Antes de usarlo con personas reales, tu organización tiene que revisar [privacidad](privacidad-rgpd.md) y [Reglamento de IA](ai-act.md).

## Qué hace Kaizen RRHH

Te ayuda a revisar muchos documentos a la vez. Por ejemplo, los CV de una oferta: en lugar de leerlos uno a uno desde cero, recibes un informe que te señala en cada CV lo relevante para el puesto, con la frase exacta del CV y el documento completo a un clic.

**No decide por ti.** No puntúa, no ordena y no descarta a nadie. Los documentos aparecen en el orden en que llegaron.

## Paso a paso

1. En Claude, escribe **/rrhh**. Se abre el panel de RRHH junto al chat.
2. **Elegir**: qué quieres hacer, el puesto y tu nombre. **Arrastra los CV a la caja de mensajes del chat y pulsa Enter**: se guardan para el proceso y no se envían a Claude. Hazlo **siempre con el panel abierto y la tarea elegida**, y sin escribir nada más en el mensaje: si no, el panel lo para y te lo explica. Si el panel no está abierto, Claude recibe el archivo tal cual. También puedes pulsar **«Añadir documentos…»**. Para empezar otro proceso, **«Nuevo proceso»**.
3. La oferta: escríbela, pulsa **«Cargar oferta desde archivo…»** o deja un fichero `oferta.pdf` junto a los CV.
4. **Comprobar**: verás qué datos personales se ocultan antes de que Claude lea nada (nombre, email, teléfono, edad…).
5. **Probar**: Claude lee 5 documentos. Abre el informe de prueba: ¿falta algo importante? ¿las citas son correctas?
6. **Confirmar**: si está bien, marca la casilla y pulsa «Empezar».
7. **Seguimiento**: Claude lee el resto, varios a la vez. Si se detiene, pulsa «Continuar donde se quedó». Al acabar, «Abrir informe».

No tiene coste aparte: usa tu plan de Claude. Con muchos documentos puede tardar un rato.

## El informe

- **Abrir informe** lo guarda en `Documentos/kaizen-rrhh/informes` y lo abre en el navegador.
- **Modo ciego** (activado al abrir): oculta nombre, edad y contacto en pantalla. El fichero sigue llevando los datos dentro: no lo compartas como si fuera anónimo.
- **Tres apartados por candidatura**: relevante para el puesto, transferible y lo que suele pasarse por alto.
- **«Ver en el documento»** abre el CV con la frase resaltada. Si una cita sale como «no verificada», compruébala.
- **Estados y notas**: marca «pendiente», «entrevistar» o «revisado» y escribe notas. Se guardan en tu navegador; expórtalas a CSV.
- **Filtros por hechos**: por ejemplo, «menciona FastAPI». El informe avisa de cuántas candidaturas oculta el filtro.
- **Nóminas**: «Todo cuadra» solo sale si están todas las cuotas de la persona trabajadora y coinciden. Si falta alguna o el cálculo tiene avisos, lo dice. Las cifras de la tabla de 2026 están pendientes de revisión por una persona.
- Si un documento aparece para **lectura manual**, léelo a mano: no es un descarte.

## Al cerrar el proceso

Los informes y la carpeta de entrada contienen datos personales. Sigue los plazos de tu organización y los pasos de [Conservación y borrado](privacidad-rgpd.md#conservación-y-borrado).
