<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="resources/verisoul-logo-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="resources/verisoul-logo-light.svg">
  <img src="resources/verisoul-logo-light.svg" alt="Verisoul logo" width="312px" style="visibility:visible;max-width:100%;">
</picture>
</p>

# React Native SDK

Verisoul provides a React Native SDK that allows you to implement fraud prevention in your cross-platform mobile applications. This guide covers the installation, configuration, and usage of the Verisoul React Native SDK.

_To run the SDK a Verisoul Project ID is required._ Schedule a call [here](https://meetings.hubspot.com/henry-legard) to get started.

## System Requirements

- React Native 0.60 or higher
- iOS 14.0 or higher
- Android API level 21 (Android 5.0) or higher
- For Expo projects: Expo SDK 45 or higher with custom development client
- SDK Size: ~90 KB (plus native iOS and Android SDK dependencies)

## Installation

#### Using NPM

```sh
npm install @verisoul_ai/react-native-verisoul
```

#### Using Yarn

```sh
yarn add @verisoul_ai/react-native-verisoul
```

#### Android Configuration

If an exception occurs during the build stating that the `ai.verisoul:android` package cannot be downloaded, add the following Maven repository inside your `android/build.gradle` file:

```groovy
allprojects {
    repositories {
        // ...
        maven { url = uri("https://us-central1-maven.pkg.dev/verisoul/android") }
    }
}
```

### Expo Projects

> **Note:** Requires custom development client (not supported in Expo Go)

**1. Install expo-dev-client:**

```sh
npx expo install expo-dev-client
```

**2. Configure `app.json`: add the plugin and set `newArchEnabled` to `true`**

```json
{
  "expo": {
    "newArchEnabled": true,
    "plugins": ["@verisoul_ai/react-native-verisoul"]
  }
}
```

**3. Install Verisoul SDK:**

```sh
npm install @verisoul_ai/react-native-verisoul
```

**4. Prebuild and run:**

```sh
npx expo prebuild --clean
npx expo run:android  # or npx expo run:ios
```

## Usage

### Initialize the SDK

The `configure()` method initializes the Verisoul SDK with your project credentials. Call `configure()` before you intend to retrieve a Verisoul session_id — only initialize the SDK if you plan to call the Verisoul API for that session.

**Parameters:**

- `environment`: The environment to use `VerisoulEnvironment.production` for production or `VerisoulEnvironment.sandbox` for testing
- `projectId`: Your unique Verisoul project identifier
- `customHostname`: Optional. A custom hostname to load the SDK from. See [Custom hostname](#custom-hostname)

**Example:**

```js
import Verisoul, {
  VerisoulEnvironment,
} from '@verisoul_ai/react-native-verisoul';

useEffect(() => {
  Verisoul.configure({
    environment: VerisoulEnvironment.production, // or VerisoulEnvironment.sandbox
    projectId: 'YOUR_PROJECT_ID',
  });
}, []);
```

> **Warning:** The production value is `VerisoulEnvironment.production`. `VerisoulEnvironment.prod` is undefined in this SDK, and an undefined environment runs against Verisoul's dev environment. In that state uploads return HTTP 401 and `getSessionID()` times out.

When called, the Verisoul SDK will initialize its components, begin collecting device telemetry data, and prepare a session ID for fraud assessment.

### Custom hostname

Available from version 0.4.80. If you have set up a [custom hostname](https://docs.verisoul.ai/integration/custom-hostname) for your project, pass it to `configure()` and the SDK loads from your hostname.

```js
Verisoul.configure({
  environment: VerisoulEnvironment.production,
  projectId: 'YOUR_PROJECT_ID',
  customHostname: 'js.example.com',
});
```

- Pass the hostname only, with no `https://`, port or path.
- Use the hostname for the environment. With `VerisoulEnvironment.sandbox`, pass the sandbox hostname, such as `sandbox.js.example.com`.
- When a custom hostname is set, the SDK always uses it. If the hostname is invalid or is not active for your project, `getSessionID()` fails with `SESSION_UNAVAILABLE`.

### getSessionId()

The `getSessionID()` method returns the current session identifier after the SDK has collected sufficient device data. This session ID is required to request a risk assessment from Verisoul's API.

**Important Notes:**

- Session IDs are short-lived and expire after 24 hours
- The session ID becomes available once minimum data collection is complete (typically within seconds)
- You should send this session ID to your backend, which can then call Verisoul's API to get a risk assessment

**Example:**

```js
const sessionId = await Verisoul.getSessionID();
```

On iOS, the SDK collects data only while the app is in the foreground. If `getSessionID()` is called while the app is in the background (for example during a silent push, background fetch, or location update), it returns once the user opens the app. A cached session is returned right away, and the timeout counts only time spent in the foreground. Don't await `getSessionID()` inside background handlers or in other code that has to finish while the app is in the background.

### Provide Touch Events

Touch event data is collected and analyzed to detect automated/bot behavior by comparing touch patterns with device sensor data. This helps identify anomalies that may indicate fraud.

**React Native Setup:**

Wrap your root component with `VerisoulTouchRootView` to automatically capture touch events across both iOS and Android:

```js
import { VerisoulTouchRootView } from '@verisoul_ai/react-native-verisoul';

function App() {
  return (
    <VerisoulTouchRootView>{/* Your app components */}</VerisoulTouchRootView>
  );
}
```

#### iOS Configuration

For iOS-specific configuration including Device Check and App Attest setup, please refer to the [iOS SDK Documentation](/integration/frontend/ios#ios-device-check).

### Error Codes

The SDK throws `VerisoulException` with the following error codes:

| Error Code | Description | Recommended Action |
| ---------- | ----------- | ------------------ |
| INVALID_ENVIRONMENT | The environment parameter passed to `Verisoul.configure()` is invalid. Valid values are `VerisoulEnvironment.production` and `VerisoulEnvironment.sandbox`. | Pass `VerisoulEnvironment.production` or `VerisoulEnvironment.sandbox` from the SDK's enum. |
| SESSION_UNAVAILABLE | A valid session ID could not be obtained. This typically occurs when Verisoul's servers are unreachable due to network blocking or a very slow connection. | • Implement exponential backoff.<br>• Prompt user to check network or disable network blocker.<br>• Log to identify blocking issues. |
| WEBVIEW_UNAVAILABLE | WebView is not available on the device. This can occur when WebView is disabled, missing, uninstalled, or corrupted on the device. | Prompt user to:<br>• Enable WebView in settings<br>• Update Android System WebView<br>• Switch devices |
| WEBVIEW_RENDERER_CRASHED | The WebView renderer process crashed, typically due to low memory or resource pressure. | • Retry the request (SDK will attempt recovery).<br>• Encourage users to update Android System WebView.<br>• Switch devices |


#### Exception Structure

All errors are thrown as `VerisoulException` with the following properties:

| Property | Type       | Description                                             |
| -------- | ---------- | ------------------------------------------------------- |
| code     | String     | One of the error codes above                            |
| message  | String     | Human-readable error description                        |
| cause    | Throwable? | The underlying exception that caused the error (if any) |

## Example

For a complete working example, see the [example folder](https://github.com/verisoul/react-native-sdk/tree/main/example) in this repository.

## Additional Resources

- [Verisoul NPM](https://www.npmjs.com/package/@verisoul_ai/react-native-verisoul)
