---
title: "User guide for HR"
description: "How to review documents with the /rrhh panel, step by step, and how to read the report."
---

> For now, use it only with test data. Before using it with real people, your organisation has to review [privacy](/kaizen-rrhh/en/uso/privacidad-rgpd/) and the [AI Act](/kaizen-rrhh/en/uso/reglamento-ia/).

The interface is in Spanish. This guide gives each button in Spanish with its meaning.

## What Kaizen RRHH does

It helps you review many documents at once. For example, the CVs for a job offer: instead of reading each one from scratch, you get a report that points out what is relevant for the job in each CV, with the exact sentence from the CV and the full document one click away.

**It does not decide for you.** It does not score, sort or reject anyone. Documents appear in the order they arrived.

## Step by step

1. In Claude, type **/rrhh**. The HR panel opens next to the chat.

   ![The /rrhh panel menu: one card per task, each with its «Empezar» (Start) button](../../../../assets/capturas/panel-menu.png)

2. **Elegir** (*Choose*): what you want to do, the job and your name. **Drag the CVs into the chat box and press Enter**: they are saved for the process and are not sent to Claude. Always do it **with the panel open and the task chosen**, and without writing anything else in the message: otherwise the panel stops it and tells you why. If the panel is not open, Claude receives the file as it is. You can also press **«Añadir documentos…»** (*Add documents*). To start another process, press **«Nuevo proceso»** (*New process*).
3. The job offer: write it, press **«Cargar oferta desde archivo…»** (*Load offer from file*) or leave a file called `oferta.pdf` next to the CVs.

   ![Preparar (Prepare) step: the comercial-b2b folder with 6 documents, the job Comercial B2B, the offer loaded from its file and the reviewer's name](../../../../assets/capturas/panel-preparar.png)

4. **Comprobar** (*Check*): you see which personal data is hidden before Claude reads anything (name, email, phone, age…).

   ![Comprobar (Check) step: 6 documents ready and what will be hidden before Claude reads anything (name, email, phone and age), with the first document as Claude will see it](../../../../assets/capturas/panel-comprobar.png)

5. **Probar** (*Try*): Claude reads 5 documents. Open the trial report: is anything important missing? Are the quotes right?

   ![Probar (Try) step finished: 5 of 5 documents read, none for manual reading, with the buttons to open the trial report, carry on or adjust the data](../../../../assets/capturas/panel-prueba.png)

6. **Confirmar** (*Confirm*): if it looks good, tick the box and press **«Empezar»** (*Start*).
7. **Seguimiento** (*Progress*): Claude reads the rest, several at a time. If it stops, press **«Continuar donde se quedó»** (*Continue where it left off*). At the end, **«Abrir informe»** (*Open report*).

There is no extra cost: it uses your Claude plan. With many documents it can take a while.

To send a file to Claude on purpose while the panel is open, start the message with «Para Claude:».

## The report

![Trial report «Candidaturas recibidas: Comercial B2B» in blind mode: application 01 with what is relevant, transferable and often missed, each point with its quote](../../../../assets/capturas/informe-candidaturas-prueba.png)

- **«Abrir informe»** saves it in the `kaizen-rrhh/informes` folder inside your documents and opens it in the browser.
- **Modo ciego** (*blind mode*, on when you open it) hides name, age and contact details on screen. The file still contains the data: do not share it as if it were anonymous.
- **Three sections per application**: relevant for the job, transferable, and what is often missed.
- **«Ver en el documento»** (*See in the document*) opens the CV with the sentence highlighted. If a quote is marked as «no verificada» (*unverified*), check it.

  ![«Ver en el documento» (See in the document): the original CV with the quoted sentence highlighted and the personal data covered by blind mode](../../../../assets/capturas/informe-ver-en-documento.png)

- **States and notes**: mark each one as «pendiente» (*pending*), «entrevistar» (*interview*) or «revisado» (*reviewed*) and write notes. They are saved in your browser; export them to CSV.
- **Filters by facts**: for example, "mentions FastAPI". The report says how many applications the filter hides.
- **Payslips**: «Todo cuadra» (*everything matches*) only appears if all the employee's contributions are there and match. If one is missing, or the calculation has warnings, it says so. The figures in the 2026 table are still waiting for review by a person.
- If a document appears for **lectura manual** (*manual reading*), read it yourself: it is not a rejection.

## When you close the process

The reports and the input folder contain personal data. Follow your organisation's retention periods and the steps in [retention and deletion](/kaizen-rrhh/en/uso/privacidad-rgpd/#retention-and-deletion).
