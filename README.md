# Daily Job Hunter 1.1

Skill de Codex para encontrar hasta diez oportunidades recientes compatibles con el CV local. Usa [Career Ops](https://github.com/career-ops-hq/career-ops) para consultar empresas en paralelo. Codex complementa la búsqueda en portales públicos, contrasta requisitos y prepara un informe en español con enlaces, motivos y condiciones por revisar.

Eco usa un agente. Balanced y Deep amplían las búsquedas y permiten delegar cuando esté autorizado. Se priorizan las últimas 24 horas y se amplía hasta siete días. El resultado puede incluir menos de diez oportunidades. El acceso a cada portal depende de su disponibilidad y de los permisos de red.

## Instalación en PowerShell

Necesitas Codex con acceso web, Git, Node.js 22.13+ de la rama 22 o 23.4+ y npm. Abre una carpeta de trabajo privada y vacía. Conserva la estructura indicada porque el script busca el motor con una ruta relativa.

```powershell
# Desde una copia Git de la versión 1.1, indica la ruta de tu copia local
git clone --branch v1.1.0 "C:/ruta/daily-job-hunter" .agents/skills/daily-job-hunter
git clone https://github.com/career-ops-hq/career-ops.git herramientas-empleo/career-ops
Set-Location herramientas-empleo/career-ops
git checkout fac04c36edd8eb65fc9eb7819ba217ac9ca3ede1
npm ci
node doctor.mjs --json
Set-Location ../..
```

Si ya tienes Career Ops configurado en esa ruta, conserva tu instalación. Abre el proyecto en Codex y pídele que complete el onboarding de Career Ops con una copia local de tu CV. Revisa cargos, idiomas, países y salario. El diagnóstico debe indicar `onboardingNeeded: false` y no listar plantillas pendientes. Configura el navegador según la guía del motor si necesitas fuentes que lo requieran.

## Uso

Abre una sesión nueva de Codex en la raíz y escribe «Usa $daily-job-hunter en modo Eco con mi perfil de Career Ops». Para modificar las empresas revisa `scripts/boards.yml`. La versión 1.1 incorpora 32 fuentes corporativas internacionales y las fichas de 41 empleadores identificados en resultados de trabajo remoto de Computrabajo Venezuela el 19 de diciembre de 2026. El catálogo regional ayuda a priorizar las ofertas de las páginas consultadas. No se escanean por separado las 41 páginas ni se garantiza que cada empresa admita candidatos de Venezuela.

En Windows se requiere PowerShell 7 (pwsh) para el complemento regional. El escáner de Career Ops consulta empresas en paralelo y después el complemento regional revisa hasta 45 fichas con dos consultas simultáneas. El código 2 indica cobertura parcial. Revisa los errores en scan.json y regional.json antes de interpretar una lista vacía. Estas instantáneas se reemplazan con cada ejecución.

El informe separa sueldo fijo, comisiones, proyectos freelance y pago por confirmar. La revisión manual debe justificar la fuente directa, país, vigencia, remuneración y requisitos. El script comprueba la presencia de esas evidencias, no la veracidad de su contenido.

El contador local de Codex mide desde scan hasta report --save o finish. Lee los eventos de consumo del hilo actual en CODEX_HOME/sessions y escribe solo cifras y fechas en usage.jsonl junto al informe. La caché forma parte de la entrada. La diferencia entre los últimos contadores disponibles puede excluir la última respuesta e incluir otras tareas del mismo hilo. Si falta telemetría se guarda null. No equivale al importe facturado. Evita compartir la carpeta de informes.

Para probar los filtros y el escáner por separado desde la raíz del proyecto:

```powershell
node --test .agents/skills/daily-job-hunter/scripts/hunt.test.mjs
node .agents/skills/daily-job-hunter/scripts/hunt.mjs scan
```

El escáner devuelve candidatos. La revisión de requisitos y la búsqueda web las hace el agente. Para previsualizar un informe usa `node .agents/skills/daily-job-hunter/scripts/hunt.mjs report ruta.json` con el formato de [SKILL.md](SKILL.md). Añade `--save` para guardar el Markdown y actualizar el historial en `herramientas-empleo/career-ops/reports/daily-job-hunter/`.

## Privacidad y límites

Mantén CV, credenciales, informes y datos del candidato fuera del repositorio de la skill. No se envían postulaciones ni correos. La ejecución programada se configura por separado. La puntuación refleja afinidad con el perfil, sin predecir contrataciones.
