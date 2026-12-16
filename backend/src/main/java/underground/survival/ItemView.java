
package underground.survival;

public record ItemView(
    int id,
    String name,
    int quantity,
    String condition,
    int slots,
    boolean consumable
) implements java.io.Serializable {}
