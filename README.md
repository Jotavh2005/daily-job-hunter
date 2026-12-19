# Daily Job Hunter 1.0

Skill de Codex para encontrar hasta diez oportunidades recientes compatibles con el CV local. Usa [Career Ops](https://github.com/career-ops-hq/career-ops) para consultar empresas en paralelo. Codex complementa la búsqueda en portales públicos, contrasta requisitos y prepara un informe en español con enlaces, motivos y condiciones por revisar.

Eco usa un agente. Balanced y Deep amplían las búsquedas y permiten delegar cuando esté autorizado. Se priorizan las últimas 24 horas y se amplía hasta siete días. El resultado puede incluir menos de diez oportunidades. El acceso a cada portal depende de su disponibilidad y de los permisos de red.

## Instalación en PowerShell

Necesitas Codex con acceso web, Git, Node.js 22.13+ de la rama 22 o 23.4+ y npm. Abre una carpeta de trabajo privada y vacía. Conserva la estructura indicada porque el script busca el motor con una ruta relativa.

```powershell
git clone --branch v1.0.0 https://github.com/Jotavh2005/daily-job-hunter.git .agents/skills/daily-job-hunter
git clone https://github.com/career-ops-hq/career-ops.git herramientas-empleo/career-ops
Set-Location herramientas-empleo/career-ops
git checkout fac04c36edd8eb65fc9eb7819ba217ac9ca3ede1
npm ci
node doctor.mjs --json
Set-Location ../..
```

Si ya tienes Career Ops configurado en esa ruta, conserva tu instalación. Abre el proyecto en Codex y pídele que complete el onboarding de Career Ops con una copia local de tu CV. Revisa cargos, idiomas, países y salario. El diagnóstico debe indicar `onboardingNeeded: false` y no listar plantillas pendientes. Configura el navegador según la guía del motor si necesitas fuentes que lo requieran.

## Uso

Abre una sesión nueva de Codex en la raíz y escribe «Usa $daily-job-hunter en modo Eco con mi perfil de Career Ops». Para modificar las empresas revisa `scripts/boards.yml`. Esta versión incluye tres fuentes iniciales y palabras clave de ventas, soporte y administración.

Para probar los filtros y el escáner por separado desde la raíz del proyecto:

```powershell
node --test .agents/skills/daily-job-hunter/scripts/hunt.test.mjs
node .agents/skills/daily-job-hunter/scripts/hunt.mjs scan
```

El escáner devuelve candidatos. La revisión de requisitos y la búsqueda web las hace el agente. Para previsualizar un informe usa `node .agents/skills/daily-job-hunter/scripts/hunt.mjs report ruta.json` con el formato de [SKILL.md](SKILL.md). Añade `--save` para guardar el Markdown y actualizar el historial en `herramientas-empleo/career-ops/reports/daily-job-hunter/`.

## Privacidad y límites

Mantén CV, credenciales, informes y datos del candidato fuera del repositorio de la skill. No se envían postulaciones ni correos. La ejecución programada se configura por separado. La puntuación refleja afinidad con el perfil, sin predecir contrataciones.
