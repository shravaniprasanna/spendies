
import com.sun.net.httpserver.HttpServer;
import com.sun.net.httpserver.HttpExchange;

import java.net.InetSocketAddress;
import java.io.*;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import java.util.regex.*;


public class Main {

    private static ExpenseManager manager = new ExpenseManager();

    private static AllowanceManager allowanceManager =
            new AllowanceManager();


    public static void main(String[] args) throws IOException {

        HttpServer server = HttpServer.create(
            new InetSocketAddress(8080), 0
        );

        server.createContext(
            "/api/expenses", Main::handleExpenses
        );

        server.createContext(
            "/api/allowance", Main::handleAllowance
        );

        server.createContext(
            "/", Main::handleWebsite
        );

        server.start();

        System.out.println("Spendies is running!");
        System.out.println("Open http://localhost:8080");
    }


    // EXPENSE API

    private static void handleExpenses(HttpExchange exchange)
            throws IOException {

        String method = exchange.getRequestMethod();
        String path = exchange.getRequestURI().getPath();

        try {

            if (method.equals("GET")) {

                StringBuilder json = new StringBuilder("[");
                boolean first = true;

                for (Expense e : manager.getExpenses()) {

                    if (!first) {
                        json.append(",");
                    }

                    first = false;

                    json.append("{")
                        .append("\"id\":").append(e.getId()).append(",")
                        .append("\"amount\":").append(e.getAmount()).append(",")
                        .append("\"description\":\"")
                        .append(escape(e.getDescription())).append("\",")
                        .append("\"date\":\"")
                        .append(escape(e.getDate())).append("\",")
                        .append("\"category\":\"")
                        .append(escape(e.getCategory())).append("\"")
                        .append("}");
                }

                json.append("]");

                send(exchange, 200, json.toString());

            } else if (method.equals("POST")) {

                String body = new String(
                    exchange.getRequestBody().readAllBytes(),
                    StandardCharsets.UTF_8
                );

                double amount = Double.parseDouble(
                    getValue(body, "amount")
                );

                String description = getValue(body, "description");
                String category = getValue(body, "category");
                String date = getValue(body, "date");

                if (amount <= 0 || description.isBlank()
                        || date.isBlank()
                        || !(category.equals("Food")
                        || category.equals("Travel")
                        || category.equals("Shopping")
                        || category.equals("Education")
                        || category.equals("Entertainment")
                        || category.equals("Health")
                        || category.equals("Other"))) {

                    send(exchange, 400,
                        "{\"error\":\"Invalid expense details\"}");
                    return;
                }

                int id = manager.getNextId();

                Expense expense;

                if (category.equals("Food")) {

                    expense = new FoodExpense(
                        id, amount, description, date
                    );

                } else if (category.equals("Travel")) {

                    expense = new TravelExpense(
                        id, amount, description, date
                    );

                } else {

                    expense = new GeneralExpense(
                        id, amount, description, date, category
                    );
                }

                manager.addExpense(expense);

                send(exchange, 200,
                    "{\"message\":\"Expense added successfully\"}");

            } else if (method.equals("DELETE")) {

                String[] parts = path.split("/");
                int id = Integer.parseInt(parts[parts.length - 1]);

                manager.deleteExpense(id);

                send(exchange, 200,
                    "{\"message\":\"Expense deleted successfully\"}");

            } else {

                send(exchange, 405,
                    "{\"error\":\"Method not allowed\"}");
            }

        } catch (Exception e) {

            send(exchange, 400,
                "{\"error\":\"Invalid expense request\"}");
        }
    }


    // ALLOWANCE API

    private static void handleAllowance(HttpExchange exchange)
            throws IOException {

        String method = exchange.getRequestMethod();

        try {

            if (method.equals("GET")) {

                if (!allowanceManager.hasAllowance()) {

                    send(exchange, 200,
                        "{\"hasAllowance\":false}");

                    return;
                }

                String json = "{"
                    + "\"hasAllowance\":true,"
                    + "\"amount\":" + allowanceManager.getAmount() + ","
                    + "\"receivedDate\":\""
                    + allowanceManager.getReceivedDate() + "\","
                    + "\"nextAllowanceDate\":\""
                    + allowanceManager.getNextAllowanceDate() + "\""
                    + "}";

                send(exchange, 200, json);

            } else if (method.equals("POST")) {

                String body = new String(
                    exchange.getRequestBody().readAllBytes(),
                    StandardCharsets.UTF_8
                );

                double amount = Double.parseDouble(
                    getValue(body, "amount")
                );

                String receivedDate =
                    getValue(body, "receivedDate");

                String nextDate =
                    getValue(body, "nextAllowanceDate");

                allowanceManager.saveAllowance(
                    amount, receivedDate, nextDate
                );

                send(exchange, 200,
                    "{\"message\":\"Allowance saved successfully\"}");

            } else {

                send(exchange, 405,
                    "{\"error\":\"Method not allowed\"}");
            }

        } catch (Exception e) {

            send(exchange, 400,
                "{\"error\":\"Invalid allowance details\"}");
        }
    }


    // READ VALUES FROM JSON

    private static String getValue(String json, String key) {

        Pattern pattern = Pattern.compile(
            "\"" + key + "\"\\s*:\\s*(?:\"((?:\\\\.|[^\"\\\\])*)\"|([0-9.]+))"
        );

        Matcher matcher = pattern.matcher(json);

        if (matcher.find()) {

            String value = matcher.group(1) != null
                ? matcher.group(1)
                : matcher.group(2);

            if (matcher.group(1) != null) {

                return value.replace("\\\"", "\"")
                            .replace("\\\\", "\\");
            }

            return value;
        }

        throw new IllegalArgumentException("Missing " + key);
    }


    // ESCAPE SPECIAL CHARACTERS

    private static String escape(String value) {

        return value.replace("\\", "\\\\")
                    .replace("\"", "\\\"")
                    .replace("\n", "\\n")
                    .replace("\r", "\\r");
    }


    // SERVE WEBSITE FILES

    private static void handleWebsite(HttpExchange exchange)
            throws IOException {

        String path = exchange.getRequestURI().getPath();

        if (path.equals("/")) {
            path = "/index.html";
        }

        Path root = Paths.get("frontend")
                         .toAbsolutePath()
                         .normalize();

        Path file = root.resolve(path.substring(1))
                        .normalize();

        if (!file.startsWith(root)
                || !Files.exists(file)
                || Files.isDirectory(file)) {

            send(exchange, 404,
                "{\"error\":\"File not found\"}");

            return;
        }

        String type = "text/plain";

        if (path.endsWith(".html")) {
            type = "text/html";
        }

        if (path.endsWith(".css")) {
            type = "text/css";
        }

        if (path.endsWith(".js")) {
            type = "application/javascript";
        }

        byte[] content = Files.readAllBytes(file);

        exchange.getResponseHeaders().set(
            "Content-Type", type + "; charset=UTF-8"
        );

        exchange.sendResponseHeaders(200, content.length);

        exchange.getResponseBody().write(content);
        exchange.close();
    }


    // SEND RESPONSE

    private static void send(
        HttpExchange exchange,
        int status,
        String response
    ) throws IOException {

        byte[] bytes = response.getBytes(
            StandardCharsets.UTF_8
        );

        exchange.getResponseHeaders().set(
            "Content-Type", "application/json; charset=UTF-8"
        );

        exchange.sendResponseHeaders(status, bytes.length);

        exchange.getResponseBody().write(bytes);
        exchange.close();
    }

}
