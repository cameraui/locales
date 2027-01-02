# camera.ui - Locales

The texts of camera.ui in every language, as one npm package and one Go module.

| Language | Code |
| -------- | ---- |
| English  | `en` |
| German   | `de` |
| Czech    | `cs` |

A language is missing, or a sentence sounds wrong? See [CONTRIBUTING.md](./CONTRIBUTING.md). You need no code for it, and a translation does not have to be complete.

## Structure

Every language has a folder under [`locales`](./locales), with one JSON file per topic. English is the template. A text that a language does not have shows in English.

| File                         | Texts                                                    |
| ---------------------------- | -------------------------------------------------------- |
| `account.json`               | Account, sign-in with two factors, roles, API tokens     |
| `appearance.json`            | Theme, language, navigation                              |
| `apple_tv.json`              | The Apple TV app                                         |
| `assistant.json`             | The assistant and its conversations                      |
| `assistant_settings.json`    | Models, behavior and schedules of the assistant          |
| `automation_actions.json`    | Actions of an automation                                 |
| `automation_conditions.json` | Conditions of an automation                              |
| `automation_triggers.json`   | Triggers of an automation                                |
| `automation_variables.json`  | Variables of an automation                               |
| `automations.json`           | Automations: list, editor, runs                          |
| `backup.json`                | Backup, restore, move to another server                  |
| `camera_settings.json`       | Settings of a camera                                     |
| `cameras.json`               | Cameras: list, adding, sharing                           |
| `common.json`                | Buttons, fields and messages without an object           |
| `desktop.json`               | The desktop app: menus, start page, updates              |
| `detection.json`             | Trying out and tuning detection                          |
| `diagnostics.json`           | Diagnostics of the server, this device and the live view |
| `event_trace.json`           | What happened during an event                            |
| `events.json`                | Events: their names, sounds, notifications               |
| `faces.json`                 | People and faces                                         |
| `first_steps.json`           | The first setup                                          |
| `floorplan.json`             | The floor plan                                           |
| `home.json`                  | The home page                                            |
| `home_groups.json`           | Groups on the home page: lights, locks, climate          |
| `home_assistant.json`        | The Home Assistant integration and its cards             |
| `live.json`                  | Live view, player, camera views                          |
| `login.json`                 | Sign in                                                  |
| `logs.json`                  | Logs, console, terminal                                  |
| `metrics.json`               | Metrics and benchmark                                    |
| `mobile_app.json`            | System texts of the phone app: permissions, push buttons |
| `mqtt.json`                  | MQTT                                                     |
| `navigation.json`            | Pages, menus, search                                     |
| `notification_center.json`   | The list of notifications                                |
| `notification_settings.json` | Which notifications arrive where                         |
| `nvr.json`                   | NVR: storage, health, plan                               |
| `plugins.json`               | Plugins and the store                                    |
| `quick_actions.json`         | Pause detection, mute, privacy                           |
| `recordings.json`            | Recordings and export                                    |
| `remote_access.json`         | Remote access                                            |
| `search.json`                | Search in recordings                                     |
| `sensor_controls.json`       | Buttons of the sensor tiles                              |
| `sensor_states.json`         | States, by type of sensor                                |
| `sensor_types.json`          | Types and properties of sensors                          |
| `sensors.json`               | Sensors: list, adding, history                           |
| `server_notifications.json`  | Notifications of the server                              |
| `servers.json`               | Servers and the connection to them                       |
| `streaming.json`             | Streaming, relay, ports                                  |
| `system.json`                | Server settings: certificate, units, restart             |
| `timeline.json`              | The timeline                                             |
| `training.json`              | Pictures for training                                    |
| `updates.json`               | Updates                                                  |
| `workers.json`               | Workers                                                  |
| `zones.json`                 | Zones and lines                                          |

## Use

```ts
import { translate } from '@camera.ui/locales';
import events from '@camera.ui/locales/events';

translate(events, 'de', 'camera.offline_body', { camera: 'Garden' });
```

`@camera.ui/locales/events` holds all languages, `@camera.ui/locales/events/de` a single one.

The interface loads one file per language with everything it shows, ready for vue-i18n:

```ts
import { loadInterface } from '@camera.ui/locales/interface';

const { messages } = await loadInterface('de');
i18n.global.setLocaleMessage('de', messages);
```

```go
catalog, err := locales.Load(locales.Events)
catalog.Text("de", "camera.offline_body", locales.Args{"camera": "Garden"})
```

---

_Part of [camera.ui](https://cameraui.com), the local-first camera and NVR platform._
