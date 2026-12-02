<script lang="ts">
  // Your router's link and a custom separator
  import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "$lib/components/keyframery/breadcrumb"
</script>

<Breadcrumb>
  <BreadcrumbList>
    <BreadcrumbItem>
      <BreadcrumbLink>
        {#snippet render({ props })}
          <a {...props} href="/team">Team</a>
        {/snippet}
      </BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbSeparator>/</BreadcrumbSeparator>
    <BreadcrumbItem>
      <BreadcrumbLink>
        {#snippet render({ props })}
          <a {...props} href="/team/members">Members</a>
        {/snippet}
      </BreadcrumbLink>
    </BreadcrumbItem>
    <BreadcrumbSeparator>/</BreadcrumbSeparator>
    <BreadcrumbItem><BreadcrumbPage>Inès Laurent</BreadcrumbPage></BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>
