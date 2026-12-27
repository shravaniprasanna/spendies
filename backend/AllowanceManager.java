
import java.io.*;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

public class AllowanceManager {

    private double amount;
    private String receivedDate;
    private String nextAllowanceDate;

    private final Path file =
        Paths.get("data", "allowance.txt");

    public AllowanceManager() {
        loadAllowance();
    }

    public void saveAllowance(double amount,
                              String receivedDate,
                              String nextAllowanceDate)
            throws IOException {

        if (amount <= 0) {
            throw new IllegalArgumentException("Invalid amount");
        }

        LocalDate received = LocalDate.parse(receivedDate);
        LocalDate next = LocalDate.parse(nextAllowanceDate);

        if (!next.isAfter(received)) {
            throw new IllegalArgumentException(
                "Next allowance date must be later"
            );
        }

        Files.createDirectories(file.getParent());

        String data = amount + "|" +
                      receivedDate + "|" +
                      nextAllowanceDate;

        Files.writeString(
            file, data, StandardCharsets.UTF_8
        );

        this.amount = amount;
        this.receivedDate = receivedDate;
        this.nextAllowanceDate = nextAllowanceDate;
    }

    private void loadAllowance() {
        try {
            if (!Files.exists(file)) {
                return;
            }

            String data = Files.readString(
                file, StandardCharsets.UTF_8
            );

            String[] parts = data.trim().split("\\|", 3);

            if (parts.length == 3) {
                amount = Double.parseDouble(parts[0]);
                receivedDate = parts[1];
                nextAllowanceDate = parts[2];
            }

        } catch (Exception e) {
            System.out.println("Could not load allowance.");
        }
    }

    public double getAmount() {
        return amount;
    }

    public String getReceivedDate() {
        return receivedDate;
    }

    public String getNextAllowanceDate() {
        return nextAllowanceDate;
    }

    public boolean hasAllowance() {
        return amount > 0;
    }
}
