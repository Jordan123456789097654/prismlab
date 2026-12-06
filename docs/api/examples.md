# API examples

These examples show common tasks in three languages. They assume the server is at `http://localhost:8080`.

## Check the server

=== "curl"

    ```bash
    curl http://localhost:8080/api/v1/status
    ```

=== "JavaScript"

    ```javascript
    const res = await fetch("http://localhost:8080/api/v1/status");
    console.log(await res.json());
    ```

=== "Python"

    ```python
    import requests
    print(requests.get("http://localhost:8080/api/v1/status").json())
    ```

## List addons and their status

=== "curl"

    ```bash
    curl http://localhost:8080/api/v1/addons
    ```

=== "JavaScript"

    ```javascript
    const { addons } = await (await fetch("http://localhost:8080/api/v1/addons")).json();
    for (const a of addons) console.log(a.id, a.status);
    ```

=== "Python"

    ```python
    import requests
    for a in requests.get("http://localhost:8080/api/v1/addons").json()["addons"]:
        print(a["id"], a["status"])
    ```

## Fetch a page through PrismLab

=== "curl"

    ```bash
    curl -L "http://localhost:8080/api/v1/proxy?url=https%3A%2F%2Fexample.com" -o page.html
    ```

=== "JavaScript"

    ```javascript
    const target = encodeURIComponent("https://example.com");
    const html = await (await fetch(`http://localhost:8080/api/v1/proxy?url=${target}`)).text();
    console.log(html.length);
    ```

=== "Python"

    ```python
    import requests
    r = requests.get("http://localhost:8080/api/v1/proxy", params={"url": "https://example.com"})
    print(r.status_code, len(r.text))
    ```

## Turn an addon off and on

=== "curl"

    ```bash
    curl -X POST http://localhost:8080/api/v1/addons/dark-demo/disable
    curl -X POST http://localhost:8080/api/v1/addons/dark-demo/enable
    ```

=== "JavaScript"

    ```javascript
    await fetch("http://localhost:8080/api/v1/addons/dark-demo/disable", { method: "POST" });
    ```

=== "Python"

    ```python
    import requests
    requests.post("http://localhost:8080/api/v1/addons/dark-demo/disable")
    ```

## Handle a rate limit

=== "JavaScript"

    ```javascript
    async function getWithRetry(url) {
      for (let attempt = 0; attempt < 3; attempt++) {
        const res = await fetch(url);
        if (res.status !== 429) return res;
        const wait = Number(res.headers.get("retry-after") || 5);
        await new Promise((r) => setTimeout(r, wait * 1000));
      }
      throw new Error("Still rate limited after 3 tries");
    }
    ```
